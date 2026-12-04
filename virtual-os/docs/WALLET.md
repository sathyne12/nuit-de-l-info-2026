# Portefeuille (argent du joueur)

L'OS gère **un seul portefeuille**, celui du joueur. Les applications, les widgets et le jeu Babylon.js lisent et modifient le même solde.

- **Montants :** des entiers positifs, en unités de la monnaie du jeu. Il n'y a pas de centimes, ce qui évite les erreurs d'arrondi.
- **Solde :** il ne devient jamais négatif. Un débit trop élevé est refusé.
- **Historique :** chaque opération est enregistrée avec son montant, le solde après l'opération, son motif et son auteur. Les 200 dernières opérations sont conservées.
- **Sauvegarde :** le solde est enregistré immédiatement, sous la clé `system:wallet`.
- **Monnaie :** le nom, le symbole et le solde de départ se règlent dans `src/config/wallet.ts`. Par défaut : « euros », symbole `€`, solde de départ 500.

Le service est `WalletService` (`src/core/wallet/`), accessible par `kernel.wallet`.

## Depuis une application ou un widget

Déclarer la permission dans le manifeste :

```ts
export default defineApp({
  id: "boutique",
  // …
  permissions: ["wallet"],
});
```

### Hook React

```tsx
import { useWallet } from "@/sdk";

function Boutique() {
  const wallet = useWallet();   // réactif : le composant se met à jour à chaque opération

  const acheter = () => {
    const result = wallet.debit(120, "Achat : ration");
    if (!result.ok) notify({ title: "Achat impossible", message: result.message, type: "error" });
  };

  return (
    <>
      <p>Solde : {wallet.format(wallet.balance)}</p>   {/* « 500 € » */}
      <button disabled={!wallet.canAfford(120)} onClick={acheter}>Acheter</button>
    </>
  );
}
```

`useWallet()` renvoie `{ balance, transactions, currency, canAfford, credit, debit, format }`.

### API `os.wallet`

```ts
const os = useOS();

os.wallet.balance();                         // 500
os.wallet.canAfford(120);                    // true
os.wallet.credit(50, "Mission terminée");    // { ok: true, balance: 550, transaction }
os.wallet.debit(9999, "Trop cher");          // { ok: false, error: "insufficient-funds", message, balance }
os.wallet.transactions(10);                  // 10 dernières opérations, de la plus récente à la plus ancienne
os.wallet.format(1250);                      // « 1 250 € »
os.wallet.currency;                          // { name: "euros", symbol: "€" }
os.wallet.subscribe((balance, transaction) => {});   // retiré automatiquement à la fermeture
os.wallet.set(0, "Remise à zéro");           // permissions "wallet" ET "system"
```

`credit`, `debit` et `set` ne lèvent pas d'exception quand l'opération est refusée. Ils renvoient `{ ok: false, error, message }`, avec ces codes d'erreur :

| `error` | Cause |
| --- | --- |
| `insufficient-funds` | débit supérieur au solde |
| `invalid-amount` | montant nul, négatif, décimal ou non numérique |

Seule une permission manquante lève une exception, `PermissionDeniedError`.

L'auteur (`transaction.source`) est rempli automatiquement avec l'id de l'application, `widget:<id>` pour un widget, `game` pour le jeu, ou `system`.

### Événement

Chaque opération émet `wallet:changed` sur le bus, avec la charge `{ balance, previous, transaction }` :

```ts
useEvent("wallet:changed", ({ balance, transaction }) => {});
```

## Depuis le jeu (GameBridge)

Le jeu n'a pas besoin de permission : il passe par les messages du pont.

**Jeu → OS :**

| Message | Charge utile | Effet |
| --- | --- | --- |
| `wallet:credit` | `{ amount, reason?, requestId? }` | ajoute `amount` |
| `wallet:debit` | `{ amount, reason?, requestId? }` | retire `amount`, refusé si le solde est insuffisant |
| `wallet:set` | `{ balance, reason?, requestId? }` | fixe le solde (chargement d'une sauvegarde du jeu) |
| `wallet:sync` | `{}` | redemande le solde |

**OS → jeu :**

| Message | Charge utile | Quand |
| --- | --- | --- |
| `wallet:changed` | `{ balance, transaction \| null }` | à la connexion (`transaction: null`), après chaque opération, quelle que soit son origine, et en réponse à `wallet:sync` |
| `wallet:result` | `{ requestId \| null, ok, balance, error?, message? }` | en réponse à chaque `wallet:credit`, `wallet:debit` ou `wallet:set` |

Exemple côté Babylon.js :

```ts
const bridge = createGameBridge();

// Affichage du solde dans le HUD
bridge.host.on("wallet:changed", ({ balance }) => hud.setMoney(balance));

// Récompense
bridge.host.emit("wallet:credit", { amount: 75, reason: "Échantillon analysé" });

// Achat avec réponse : requestId permet de retrouver la demande
const requestId = crypto.randomUUID();
const off = bridge.host.on("wallet:result", (result) => {
  if (result.requestId !== requestId) return;
  off();
  if (result.ok) inventory.add("ration");
  else hud.toast(result.message ?? "Achat refusé");
});
bridge.host.emit("wallet:debit", { amount: 120, reason: "Distributeur : ration", requestId });
```

Le portefeuille reste dans l'OS : si le jeu a sa propre sauvegarde, il envoie `wallet:set` au chargement, puis il suit `wallet:changed`.

## Tester en mode DEMO

Dans **Outils dev**, l'onglet **Portefeuille** permet de :

- voir le solde et l'historique ;
- créditer, débiter ou fixer le solde, soit comme une application (`os.wallet`), soit comme le jeu (messages `wallet:*`, avec la réponse `wallet:result`) ;
- réinitialiser le portefeuille (solde de départ, historique vidé), avec `os.dev.resetWallet()`.
