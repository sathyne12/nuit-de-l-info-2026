import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ExternalLink, Minus, Plus, Search, ShoppingBag, Square, Trash2, Volume2 } from "lucide-react";
import {
  ItemIcon,
  cn,
  useAppStorage,
  useInventory,
  useOS,
  usePlayerProfile,
  useRecommendations,
  useWallet,
  useWindow,
  type Recommendation,
} from "@/sdk";
import { NEED_LABEL, PRODUCTS, type Product, type ProductNeed, type Profile } from "./data";

/** Paramètres d'ouverture : une notification de recommandation ouvre la boutique sur un produit. */
type OpenArgs = { productId?: string } | undefined;
import "./decathlon.css";

/* Hallmark · waive 26b · disabled states are styled inline on the buttons that can be disabled */
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dkt-blue)]";
const BTN_PRIMARY = cn(
  "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--dkt-blue)] px-5 font-semibold text-white transition-colors hover:bg-[var(--dkt-blue-strong)] active:brightness-95 disabled:cursor-not-allowed disabled:bg-[var(--dkt-line)] disabled:text-[var(--dkt-muted)]",
  FOCUS,
);
const BTN_SECONDARY = cn(
  "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--dkt-ink)] px-5 font-semibold text-[var(--dkt-ink)] transition-colors hover:bg-[var(--dkt-page)] active:bg-[var(--dkt-line)] disabled:cursor-not-allowed disabled:opacity-40",
  FOCUS,
);

type CartLine = {
  productId: string;
  /** Taille choisie ("" si le produit n'en a pas). */
  size: string;
  quantity: number;
};
interface Order {
  lines: Array<CartLine & { name: string; total: number }>;
  total: number;
}
type View = { name: "home" } | { name: "product"; id: string } | { name: "cart" } | { name: "done"; order: Order };

// Valeurs par défaut stables (useAppStorage les compare par référence).
const EMPTY_CART: CartLine[] = [];

const PROFILES: Array<{ value: Profile; label: string }> = [
  { value: "beginner", label: "Débutant" },
  { value: "expert", label: "Expert" },
];

const byId = (id: string) => PRODUCTS.find((product) => product.id === id);

export default function DecathlonApp() {
  const os = useOS();
  const wallet = useWallet();
  const inventory = useInventory();
  const recommendations = useRecommendations();
  const { args } = useWindow();
  const [cart, storeCart] = useAppStorage<CartLine[]>("cart", EMPTY_CART);
  // Dernière version du panier : deux ajouts rapprochés (avant le rendu suivant) ne doivent pas s'écraser.
  const latestCart = useRef(cart);
  latestCart.current = cart;
  const saveCart = (lines: CartLine[]) => {
    latestCart.current = lines;
    storeCart(lines);
  };
  // Profil partagé avec les recommandations automatiques : « expert » affiche les caractéristiques techniques.
  const [profile, setProfile] = usePlayerProfile();
  const [view, setView] = useState<View>(() => {
    const productId = (args as OpenArgs)?.productId;
    return productId && byId(productId) ? { name: "product", id: productId } : { name: "home" };
  });
  // Boutique déjà ouverte : une nouvelle recommandation y affiche le produit proposé.
  useEffect(() => {
    const productId = (args as OpenArgs)?.productId;
    if (productId && byId(productId)) setView({ name: "product", id: productId });
  }, [args]);
  const [need, setNeed] = useState<ProductNeed | "all">("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + (byId(line.productId)?.price ?? 0) * line.quantity, 0);

  /** Combien d'exemplaires on peut encore ajouter : limite de pile de l'objet, moins le sac et le panier. */
  const room = (product: Product) => {
    const max = inventory.definition(product.itemId)?.maxStack ?? 99;
    const inCart = latestCart.current.filter((line) => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
    return Math.max(0, max - inventory.count(product.itemId) - inCart);
  };

  const addToCart = (product: Product, size = product.sizes?.[0] ?? "", quantity = 1) => {
    const amount = Math.min(quantity, room(product));
    if (amount <= 0) return;
    const cart = latestCart.current;
    const existing = cart.find((line) => line.productId === product.id && line.size === size);
    saveCart(
      existing
        ? cart.map((line) => (line === existing ? { ...line, quantity: line.quantity + amount } : line))
        : [...cart, { productId: product.id, size, quantity: amount }],
    );
  };

  const setLineQuantity = (target: CartLine, quantity: number) => {
    const product = byId(target.productId);
    if (!product) return;
    const cart = latestCart.current;
    const same = (line: CartLine) => line.productId === target.productId && line.size === target.size;
    const current = cart.find(same)?.quantity ?? 0;
    const next = Math.max(0, Math.min(current + room(product), quantity));
    saveCart(next === 0 ? cart.filter((line) => !same(line)) : cart.map((line) => (same(line) ? { ...line, quantity: next } : line)));
  };

  const checkout = () => {
    setError(null);
    const lines = cart.flatMap((line) => {
      const product = byId(line.productId);
      return product ? [{ line, product }] : [];
    });
    if (lines.length === 0) return;
    const result = wallet.debit(cartTotal, `Decathlon : commande de ${cartCount} article${cartCount > 1 ? "s" : ""}`);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    for (const { line, product } of lines) inventory.add(product.itemId, line.quantity, `Achat Decathlon : ${product.name}`);
    const order: Order = {
      total: cartTotal,
      lines: lines.map(({ line, product }) => ({
        ...line,
        name: product.name,
        total: product.price * line.quantity,
      })),
    };
    saveCart([]);
    setView({ name: "done", order });
  };

  /** Besoins vitaux sous le seuil « satisfaisant » pour lesquels la boutique a quelque chose. */
  const toBuy = recommendations.filter((rec) => rec.kind === "buy");
  const toUse = recommendations.filter((rec) => rec.kind === "use");

  /** Ajoute tout le kit recommandé (ce qui n'est pas déjà dans le sac ou le panier). */
  const addKit = (rec: Recommendation) => rec.products.forEach((product) => addToCart(product));

  const needs = useMemo(() => [...new Set(PRODUCTS.map((product) => product.need))], []);
  const normalized = query.trim().toLowerCase();
  const visible = PRODUCTS.filter(
    (product) =>
      (need === "all" || product.need === need) &&
      (!normalized ||
        [product.name, product.brand ?? "", NEED_LABEL[product.need]].some((text) => text.toLowerCase().includes(normalized))),
  );

  const openProduct = (product: Product) => setView({ name: "product", id: product.id });
  const current = view.name === "product" ? byId(view.id) : undefined;

  const iconOf = (product: Product) => inventory.definition(product.itemId)?.icon ?? "Package";

  return (
    <IconOf.Provider value={iconOf}>
      <div
        className="@container flex size-full min-h-0 flex-col overflow-hidden bg-[var(--dkt-page)] text-[var(--dkt-ink)]"
      >
        <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 bg-[var(--dkt-blue)] px-4 py-2.5 text-white @[760px]:px-6">
          <button
            type="button"
            onClick={() => setView({ name: "home" })}
            className={cn("rounded-sm text-lg font-black italic leading-none", FOCUS, "focus-visible:outline-white")}
            aria-label="Accueil de la boutique"
          >
            DECATHLON
          </button>
          <label className="order-last flex h-9 min-w-0 basis-full items-center gap-2 rounded-full bg-white px-3 text-[var(--dkt-ink)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white @[760px]:order-none @[760px]:basis-auto @[760px]:flex-1">
            <Search size={16} className="shrink-0 text-[var(--dkt-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (view.name !== "home") setView({ name: "home" });
              }}
              placeholder="Rechercher un produit"
              aria-label="Rechercher un produit"
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--dkt-muted)]"
            />
          </label>
          <div className="ml-auto flex items-center gap-3">
            <div role="group" aria-label="Votre niveau" className="flex rounded-full bg-white/15 p-0.5 text-xs">
              {PROFILES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={profile === option.value}
                  onClick={() => setProfile(option.value)}
                  className={cn(
                    "h-7 rounded-full px-3 font-semibold transition-colors",
                    FOCUS,
                    "focus-visible:outline-white",
                    profile === option.value ? "bg-white text-[var(--dkt-blue)]" : "text-white hover:bg-white/15",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <span className="hidden text-sm tabular-nums @[560px]:inline" title="Solde du portefeuille">
              {wallet.format(wallet.balance)}
            </span>
            <button
              type="button"
              onClick={() => setView({ name: "cart" })}
              aria-label={`Panier, ${cartCount} article${cartCount > 1 ? "s" : ""}`}
              className={cn(
                "relative flex size-9 items-center justify-center rounded-full hover:bg-white/15",
                FOCUS,
                "focus-visible:outline-white",
              )}
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 min-w-4.5 rounded-full bg-white px-1 text-center text-[11px] font-bold leading-4.5 text-[var(--dkt-blue)] tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="vos-scroll min-h-0 flex-1">
          <div className="mx-auto w-full max-w-[1100px] px-4 py-5 @[760px]:px-6">
            {view.name === "home" && (
              <>
                {(toBuy.length > 0 || toUse.length > 0) && !normalized && need === "all" && (
                  <RecommendationList
                    toBuy={toBuy}
                    toUse={toUse}
                    room={room}
                    format={wallet.format}
                    onOpen={openProduct}
                    onAddKit={addKit}
                    onOpenInventory={() => os.apps.open("inventaire")}
                  />
                )}

                <section aria-labelledby="dkt-all">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="dkt-all" className="text-xl font-bold">
                      {normalized ? `Résultats pour « ${query.trim()} »` : "Tout l'équipement"}
                    </h2>
                    <span className="text-sm text-[var(--dkt-muted)] tabular-nums">
                      {visible.length} produit{visible.length > 1 ? "s" : ""}
                    </span>
                  </div>
                  <div role="group" aria-label="Filtrer par besoin" className="mt-3 flex flex-wrap gap-1.5">
                    {(["all", ...needs] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={need === item}
                        onClick={() => setNeed(item)}
                        className={cn(
                          "h-8 rounded-full border px-3.5 text-sm transition-colors",
                          FOCUS,
                          need === item
                            ? "border-[var(--dkt-ink)] bg-[var(--dkt-ink)] text-white"
                            : "border-[var(--dkt-line)] bg-[var(--dkt-surface)] hover:border-[var(--dkt-ink)]",
                        )}
                      >
                        {item === "all" ? "Tout" : NEED_LABEL[item]}
                      </button>
                    ))}
                  </div>
                  {visible.length === 0 ? (
                    <p className="mt-8 text-center text-sm text-[var(--dkt-muted)]">Aucun produit ne correspond.</p>
                  ) : (
                    <ProductGrid
                      products={visible}
                      profile={profile}
                      room={room}
                      owned={(product) => inventory.count(product.itemId)}
                      onOpen={openProduct}
                      onAdd={(product) => addToCart(product)}
                      format={wallet.format}
                    />
                  )}
                </section>
              </>
            )}

            {current && (
              <ProductPage
                key={current.id}
                product={current}
                profile={profile}
                room={room(current)}
                owned={inventory.count(current.itemId)}
                format={wallet.format}
                companions={companionsOf(current, inventory.definition)}
                ownedOf={inventory.count}
                onBack={() => setView({ name: "home" })}
                onAdd={(size, quantity) => addToCart(current, size, quantity)}
                onOpen={openProduct}
                onAddCompanion={(product) => addToCart(product)}
                roomOf={room}
              />
            )}

            {view.name === "cart" && (
              <CartPage
                lines={cart}
                total={cartTotal}
                balance={wallet.balance}
                format={wallet.format}
                error={error}
                room={room}
                onQuantity={setLineQuantity}
                onCheckout={checkout}
                onContinue={() => setView({ name: "home" })}
              />
            )}

            {view.name === "done" && (
              <section aria-labelledby="dkt-done" className="mx-auto max-w-xl py-6 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[var(--dkt-ok)] text-white">
                  <Check size={24} />
                </span>
                <h2 id="dkt-done" className="mt-4 text-2xl font-bold">
                  Commande payée
                </h2>
                <p className="mt-2 text-[var(--dkt-muted)]">
                  {wallet.format(view.order.total)} débités. Vos articles sont dans votre inventaire.
                </p>
                <ul className="mt-5 divide-y divide-[var(--dkt-line)] rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] text-left text-sm">
                  {view.order.lines.map((line) => (
                    <li key={`${line.productId}-${line.size}`} className="flex justify-between gap-3 px-4 py-2.5">
                      <span className="min-w-0">
                        {line.quantity} × {line.name}
                        {line.size && <span className="text-[var(--dkt-muted)]">, taille {line.size}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums">{wallet.format(line.total)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button type="button" className={cn(BTN_PRIMARY, "h-11")} onClick={() => os.apps.open("inventaire")}>
                    Ouvrir l'inventaire
                  </button>
                  <button type="button" className={cn(BTN_SECONDARY, "h-11")} onClick={() => setView({ name: "home" })}>
                    Continuer mes achats
                  </button>
                </div>
              </section>
            )}
          </div>
        </main>

        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--dkt-line)] bg-[var(--dkt-surface)] px-4 py-1.5 text-xs text-[var(--dkt-muted)]">
          <span className="ml-auto">Paiement avec le portefeuille, livraison dans votre inventaire</span>
        </footer>
      </div>
    </IconOf.Provider>
  );
}

/**
 * Propositions automatiques (src/hooks/recommendations) : objets du sac à utiliser d'abord,
 * puis équipement à acheter. Un débutant reçoit un kit complet, un expert l'article principal.
 */
function RecommendationList({
  toBuy,
  toUse,
  room,
  format,
  onOpen,
  onAddKit,
  onOpenInventory,
}: {
  toBuy: Recommendation[];
  toUse: Recommendation[];
  room: (product: Product) => number;
  format: (amount: number) => string;
  onOpen: (product: Product) => void;
  onAddKit: (rec: Recommendation) => void;
  onOpenInventory: () => void;
}) {
  return (
    <section aria-labelledby="dkt-reco" className="mb-8">
      <h2 id="dkt-reco" className="text-xl font-bold">
        Pour vos besoins du moment
      </h2>
      {toUse.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] px-4 py-3 text-sm">
          <span className="min-w-0 flex-1">Déjà dans votre sac : {toUse.map((rec) => rec.message).join(" ")}</span>
          <button type="button" className={cn(BTN_SECONDARY, "h-8 px-3.5 text-sm")} onClick={onOpenInventory}>
            Ouvrir l'inventaire
          </button>
        </div>
      )}
      <ul className="mt-3 grid gap-3 @[760px]:grid-cols-2">
        {toBuy.map((rec) => {
          const addable = rec.products.some((product) => room(product) > 0);
          return (
            <li key={rec.id} className="flex flex-col rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-4">
              <p className="text-sm">
                <span className="font-bold">{rec.title}</span>
                <span className="text-[var(--dkt-muted)]">, {rec.needName.toLowerCase()} à </span>
                <span
                  className={cn("font-semibold tabular-nums", rec.status === "watch" ? "text-[var(--dkt-warn)]" : "text-[var(--dkt-sale)]")}
                >
                  {rec.value} %
                </span>
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dkt-muted)]">{rec.message}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {rec.products.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(product)}
                      className={cn(
                        "flex items-center gap-2 rounded-full border border-[var(--dkt-line)] py-1 pl-1 pr-3 text-xs hover:border-[var(--dkt-ink)]",
                        FOCUS,
                      )}
                    >
                      <Media product={product} size="chip" />
                      <span className="max-w-44 truncate">{product.name}</span>
                      <span className="font-semibold tabular-nums">{format(product.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                <span className={cn("text-xs", rec.affordable ? "text-[var(--dkt-muted)]" : "text-[var(--dkt-sale)]")}>
                  {rec.affordable
                    ? `${rec.products.length > 1 ? "Kit" : "Total"} : ${format(rec.total)}`
                    : `Solde insuffisant pour ${format(rec.total)}`}
                </span>
                <button type="button" disabled={!addable} className={cn(BTN_PRIMARY, "h-9 px-4 text-sm")} onClick={() => onAddKit(rec)}>
                  <Plus size={16} /> {rec.products.length > 1 ? "Ajouter le kit" : "Ajouter au panier"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Icône de l'objet d'inventaire lié au produit (affichée quand il n'y a pas de photo). */
const IconOf = createContext<(product: Product) => string>(() => "Package");

/** Objets nécessaires pour utiliser le produit (ex. réchaud et cartouche pour un repas lyophilisé). */
function companionsOf(
  product: Product,
  definition: (itemId: string) =>
    | {
        name: string;
        actions?: Array<{
          requires?: string[];
          uses?: Array<{ itemId: string }>;
        }>;
      }
    | undefined,
) {
  const actions = definition(product.itemId)?.actions ?? [];
  const ids = [...new Set(actions.flatMap((action) => [...(action.requires ?? []), ...(action.uses ?? []).map((used) => used.itemId)]))];
  return ids.map((itemId) => ({
    itemId,
    name: definition(itemId)?.name ?? itemId,
    product: PRODUCTS.find((p) => p.itemId === itemId),
  }));
}

const MEDIA_ICON_SIZE = { page: 96, card: 48, line: 28, chip: 14 } as const;

function Media({ product, size }: { product: Product; size: keyof typeof MEDIA_ICON_SIZE }) {
  const iconOf = useContext(IconOf);
  const box =
    size === "page"
      ? product.image
        ? "aspect-square w-full rounded-lg"
        : "aspect-[4/3] max-h-64 w-full rounded-lg"
      : size === "card"
        ? "aspect-[4/3] w-full"
        : size === "chip"
          ? "size-6 shrink-0 rounded-full"
          : "size-16 shrink-0 rounded-md";
  if (product.image) {
    return (
      <div className={cn("overflow-hidden bg-[var(--dkt-surface)]", box)}>
        <img src={product.image} alt="" className="size-full object-contain" loading="lazy" />
      </div>
    );
  }
  return (
    <div className={cn("flex items-center justify-center bg-[var(--dkt-blue-soft)] text-[var(--dkt-blue)]", box)}>
      <ItemIcon name={iconOf(product)} size={MEDIA_ICON_SIZE[size]} />
    </div>
  );
}

function Price({ product, format, large }: { product: Product; format: (amount: number) => string; large?: boolean }) {
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-bold tabular-nums", large ? "text-3xl" : "text-lg", discount > 0 && "text-[var(--dkt-sale)]")}>
        {format(product.price)}
      </span>
      {product.oldPrice && (
        <>
          <del className="text-sm text-[var(--dkt-muted)] tabular-nums">{format(product.oldPrice)}</del>
          <span className="text-sm font-semibold text-[var(--dkt-sale)]">−{discount} %</span>
        </>
      )}
    </div>
  );
}

function ProductGrid({
  products,
  profile,
  room,
  owned,
  onOpen,
  onAdd,
  format,
}: {
  products: Product[];
  profile: Profile;
  room: (product: Product) => number;
  owned: (product: Product) => number;
  onOpen: (product: Product) => void;
  onAdd: (product: Product) => void;
  format: (amount: number) => string;
}) {
  return (
    <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4">
      {products.map((product) => {
        const left = room(product);
        const have = owned(product);
        return (
          <li
            key={product.id}
            className="dkt-card flex flex-col overflow-hidden rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)]"
          >
            <button type="button" onClick={() => onOpen(product)} className={cn("flex flex-1 flex-col text-left", FOCUS)}>
              <Media product={product} size="card" />
              <span className="flex flex-1 flex-col gap-1 p-3.5">
                <span className="text-xs text-[var(--dkt-muted)]">
                  {product.brand ? `${product.brand}, ` : ""}
                  {NEED_LABEL[product.need]}
                </span>
                <span className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</span>
                {/* Le profil change l'accroche : usage pour un débutant, caractéristique clé pour un expert. */}
                <span className="line-clamp-2 text-xs leading-relaxed text-[var(--dkt-muted)]">
                  {profile === "expert"
                    ? product.expert.specs
                        .slice(0, 2)
                        .map((spec) => `${spec.label} : ${spec.value}`)
                        .join(", ")
                    : product.beginner.why}
                </span>
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 px-3.5 pb-3.5">
              <Price product={product} format={format} />
              {left > 0 ? (
                <button
                  type="button"
                  className={cn(BTN_PRIMARY, "h-8 px-3.5 text-sm")}
                  onClick={() => onAdd(product)}
                  aria-label={`Ajouter au panier : ${product.name}`}
                >
                  <Plus size={16} /> Ajouter
                </button>
              ) : (
                <span className="text-xs text-[var(--dkt-ok)]">{have > 0 ? "Déjà dans votre sac" : "Dans le panier"}</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div
      className="inline-flex h-9 items-center rounded-full border border-[var(--dkt-line)] bg-[var(--dkt-surface)]"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label="Retirer un"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className={cn("flex size-9 items-center justify-center rounded-full hover:bg-[var(--dkt-page)] disabled:opacity-30", FOCUS)}
      >
        <Minus size={14} />
      </button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Ajouter un"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={cn("flex size-9 items-center justify-center rounded-full hover:bg-[var(--dkt-page)] disabled:opacity-30", FOCUS)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

function ProductPage({
  product,
  profile,
  room,
  owned,
  format,
  companions,
  ownedOf,
  roomOf,
  onBack,
  onAdd,
  onOpen,
  onAddCompanion,
}: {
  product: Product;
  profile: Profile;
  room: number;
  owned: number;
  format: (amount: number) => string;
  companions: ReturnType<typeof companionsOf>;
  ownedOf: (itemId: string) => number;
  roomOf: (product: Product) => number;
  onBack: () => void;
  onAdd: (size: string, quantity: number) => void;
  onOpen: (product: Product) => void;
  onAddCompanion: (product: Product) => void;
}) {
  const [size, setSize] = useState(product.sizes?.[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const speak = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const text = profile === "expert" ? product.expert.notes.join(" ") : `${product.beginner.why} ${product.beginner.tips.join(" ")}`;
    const speech = new SpeechSynthesisUtterance(`${product.name}. ${format(product.price)}. ${text}`);
    speech.lang = "fr-FR";
    speech.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(speech);
    setSpeaking(true);
  };

  const max = Math.max(1, room);
  return (
    <article>
      <button
        type="button"
        onClick={onBack}
        className={cn("mb-4 inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-[var(--dkt-blue)] hover:underline", FOCUS)}
      >
        <ArrowLeft size={16} /> Tous les produits
      </button>
      <div className="grid gap-6 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-4">
          <Media product={product} size="page" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--dkt-muted)]">
            {product.brand ? `${product.brand}, ` : ""}
            {NEED_LABEL[product.need]}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight [overflow-wrap:break-word] @[760px]:text-3xl">{product.name}</h1>
          <div className="mt-4">
            <Price product={product} format={format} large />
            {product.estimatedPrice && <p className="mt-1 text-xs text-[var(--dkt-muted)]">Prix indicatif dans le jeu</p>}
          </div>

          {product.sizes && (
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm">
                Taille : <span className="font-semibold">{size}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={size === value}
                    onClick={() => setSize(value)}
                    className={cn(
                      "h-9 min-w-12 rounded-md border px-3 text-sm",
                      FOCUS,
                      size === value ? "border-[var(--dkt-ink)] font-semibold" : "border-[var(--dkt-line)] hover:border-[var(--dkt-ink)]",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {room > 0 && <Stepper value={Math.min(quantity, max)} min={1} max={max} onChange={setQuantity} label="Quantité" />}
            <button
              type="button"
              disabled={room <= 0}
              className={cn(BTN_PRIMARY, "h-11 flex-1")}
              onClick={() => {
                onAdd(size, Math.min(quantity, max));
                setAdded(true);
                setQuantity(1);
              }}
            >
              <ShoppingBag size={18} /> Ajouter au panier
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">
            {room <= 0 ? (
              <span className="text-[var(--dkt-ok)]">
                {owned > 0 ? "Vous en avez déjà le maximum dans votre sac." : "Le maximum est déjà dans votre panier."}
              </span>
            ) : added ? (
              <span className="text-[var(--dkt-ok)]">Ajouté au panier.</span>
            ) : owned > 0 ? (
              <span className="text-[var(--dkt-muted)]">Vous en avez {owned} dans votre sac.</span>
            ) : null}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--dkt-line)] pt-3 text-sm">
            <button type="button" onClick={speak} className={cn("inline-flex items-center gap-1.5 rounded-sm hover:underline", FOCUS)}>
              {speaking ? <Square size={14} /> : <Volume2 size={16} />}
              {speaking ? "Arrêter la lecture" : "Écouter la fiche"}
            </button>
            {product.link && (
              <a
                href={product.link}
                target="_blank"
                rel="noreferrer"
                className={cn("inline-flex items-center gap-1.5 rounded-sm hover:underline", FOCUS)}
              >
                Voir sur decathlon.fr <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Fiche adaptée au profil : un débutant lit à quoi sert le produit, un expert lit ses caractéristiques. */}
      {profile === "expert" ? <ExpertSheet product={product} /> : <BeginnerSheet product={product} />}

      {product.limits && (
        <section className="mt-6 rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-5">
          <h2 className="text-base font-bold">Limites d'utilisation</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--dkt-muted)]">
            {product.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>
      )}

      {companions.length > 0 && (
        <section className="mt-6 rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-5">
          <h2 className="text-base font-bold">Pour l'utiliser, il vous faut aussi</h2>
          <ul className="mt-3 divide-y divide-[var(--dkt-line)]">
            {companions.map((companion) => {
              const have = ownedOf(companion.itemId);
              return (
                <li key={companion.itemId} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    {companion.product ? (
                      <button
                        type="button"
                        onClick={() => onOpen(companion.product!)}
                        className={cn("rounded-sm font-semibold hover:underline", FOCUS)}
                      >
                        {companion.name}
                      </button>
                    ) : (
                      <span className="font-semibold">{companion.name}</span>
                    )}
                    <span className={cn("ml-2", have > 0 ? "text-[var(--dkt-ok)]" : "text-[var(--dkt-warn)]")}>
                      {have > 0 ? `${have} dans votre sac` : "Absent de votre sac"}
                    </span>
                  </span>
                  {companion.product && roomOf(companion.product) > 0 && (
                    <button
                      type="button"
                      className={cn(BTN_SECONDARY, "h-8 px-3.5 text-sm")}
                      onClick={() => onAddCompanion(companion.product!)}
                    >
                      <Plus size={14} /> {format(companion.product.price)}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}

function BeginnerSheet({ product }: { product: Product }) {
  return (
    <section className="mt-8 rounded-lg bg-[var(--dkt-blue-soft)] p-5 @[760px]:p-6">
      <h2 className="text-lg font-bold">À quoi ça sert</h2>
      <p className="mt-2 leading-relaxed">{product.beginner.why}</p>
      <h3 className="mt-4 text-sm font-semibold">Bon à savoir</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {product.beginner.tips.map((tip) => (
          <li key={tip} className="flex gap-2">
            <Check size={16} className="mt-0.5 shrink-0 text-[var(--dkt-blue)]" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ExpertSheet({ product }: { product: Product }) {
  return (
    <section className="mt-8 grid gap-6 rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-5 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[760px]:p-6">
      <div>
        <h2 className="text-lg font-bold">Caractéristiques</h2>
        <dl className="mt-2 divide-y divide-[var(--dkt-line)] text-sm">
          {product.expert.specs.map((spec) => (
            <div key={spec.label} className="flex justify-between gap-4 py-2">
              <dt className="text-[var(--dkt-muted)]">{spec.label}</dt>
              <dd className="text-right font-semibold">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <h2 className="text-lg font-bold">Points techniques</h2>
        <ul className="mt-2 space-y-2 text-sm leading-relaxed">
          {product.expert.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CartPage({
  lines,
  total,
  balance,
  format,
  error,
  room,
  onQuantity,
  onCheckout,
  onContinue,
}: {
  lines: CartLine[];
  total: number;
  balance: number;
  format: (amount: number) => string;
  error: string | null;
  room: (product: Product) => number;
  onQuantity: (line: CartLine, quantity: number) => void;
  onCheckout: () => void;
  onContinue: () => void;
}) {
  if (lines.length === 0) {
    return (
      <section className="py-10 text-center">
        <h2 className="text-2xl font-bold">Votre panier est vide</h2>
        <p className="mt-2 text-[var(--dkt-muted)]">Ajoutez de l'équipement depuis la boutique.</p>
        <button type="button" className={cn(BTN_PRIMARY, "mt-5 h-11")} onClick={onContinue}>
          Voir les produits
        </button>
      </section>
    );
  }
  const missing = total - balance;
  return (
    <section aria-labelledby="dkt-cart">
      <h2 id="dkt-cart" className="text-2xl font-bold">
        Panier
      </h2>
      <div className="mt-4 grid gap-6 @[860px]:grid-cols-[minmax(0,1fr)_20rem]">
        <ul className="divide-y divide-[var(--dkt-line)] rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)]">
          {lines.map((line) => {
            const product = byId(line.productId);
            if (!product) return null;
            return (
              <li key={`${line.productId}-${line.size}`} className="flex flex-wrap items-center gap-4 p-4">
                <Media product={product} size="line" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="line-clamp-2 text-sm font-semibold">{product.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--dkt-muted)]">
                    {format(product.price)} l'unité
                    {line.size && `, taille ${line.size}`}
                  </p>
                </div>
                <Stepper
                  value={line.quantity}
                  min={1}
                  max={line.quantity + room(product)}
                  onChange={(quantity) => onQuantity(line, quantity)}
                  label={`Quantité : ${product.name}`}
                />
                <span className="w-20 text-right font-semibold tabular-nums">{format(product.price * line.quantity)}</span>
                <button
                  type="button"
                  aria-label={`Retirer du panier : ${product.name}`}
                  onClick={() => onQuantity(line, 0)}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-[var(--dkt-muted)] hover:bg-[var(--dkt-page)] hover:text-[var(--dkt-ink)]",
                    FOCUS,
                  )}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit rounded-lg border border-[var(--dkt-line)] bg-[var(--dkt-surface)] p-5">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Total</dt>
              <dd className="text-lg font-bold tabular-nums">{format(total)}</dd>
            </div>
            <div className="flex justify-between text-[var(--dkt-muted)]">
              <dt>Solde du portefeuille</dt>
              <dd className="tabular-nums">{format(balance)}</dd>
            </div>
            <div className="flex justify-between text-[var(--dkt-muted)]">
              <dt>Solde après achat</dt>
              <dd className={cn("tabular-nums", missing > 0 && "font-semibold text-[var(--dkt-sale)]")}>
                {format(Math.max(0, balance - total))}
              </dd>
            </div>
          </dl>
          <button type="button" disabled={missing > 0} className={cn(BTN_PRIMARY, "mt-5 h-11 w-full")} onClick={onCheckout}>
            Payer {format(total)}
          </button>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-[var(--dkt-sale)]">
            {missing > 0 ? `Il vous manque ${format(missing)}.` : error}
          </p>
          <button
            type="button"
            className={cn("mt-1 w-full rounded-sm text-sm font-semibold text-[var(--dkt-blue)] hover:underline", FOCUS)}
            onClick={onContinue}
          >
            Continuer mes achats
          </button>
        </aside>
      </div>
    </section>
  );
}
