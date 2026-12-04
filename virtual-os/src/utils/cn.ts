/** Concatène des classes CSS en ignorant les valeurs falsy. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
