// SHIM (hand-written, not generated): the console's src/utils/index.ts is large and app-bound.
// Vendored components only need these helpers, copied verbatim from it.
export const undefIf = <T>(p: boolean, x: T): T | undefined => {
  if (p) return undefined;
  return x;
};
