let counter = 0;

/** Génère un identifiant unique lisible : `prefix_xxxxxxxx`. */
export function createId(prefix = "id"): string {
  counter += 1;
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}${counter.toString(36)}`;
}
