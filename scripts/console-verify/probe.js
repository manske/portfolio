// Style probe, evaluated inside a page (the live console, or a portfolio replica).
// Given checks [{ key, sel }], returns { key: { rect, style } } for the first match of each
// selector. Rects are relative to `rootSel` (the app root), so the two pages line up.
// Used by scripts/console-verify/run.mjs; paste-able into a browser console as well.
(checks, rootSel) => {
  const root = document.querySelector(rootSel) ?? document.body;
  const r0 = root.getBoundingClientRect();
  const PROPS = [
    "font-family", "font-size", "font-weight", "line-height", "letter-spacing",
    "color", "background-color", "text-align", "text-transform",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "border-top-width", "border-top-color", "border-bottom-width", "border-bottom-color",
    "border-left-width", "border-right-width", "border-radius", "box-shadow",
    "gap", "opacity", "fill", "stroke",
  ];
  const out = {};
  for (const { key, sel } of checks) {
    const el = root.querySelector(sel) ?? document.querySelector(sel);
    if (!el) { out[key] = null; continue; }
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const style = {};
    for (const p of PROPS) style[p] = cs.getPropertyValue(p);
    // First family only, unquoted: the stacks differ in fallbacks, not in the face that renders.
    style["font-family"] = style["font-family"].split(",")[0].replace(/["']/g, "").trim();
    out[key] = {
      rect: { x: Math.round(r.left - r0.left), y: Math.round(r.top - r0.top), w: Math.round(r.width), h: Math.round(r.height) },
      text: el.childElementCount === 0 ? el.textContent.trim().slice(0, 40) : undefined,
      style,
    };
  }
  return out;
};
