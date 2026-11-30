"use client";

// Shows a fixed-size console frame (1280×800 by default) scaled down to the width it's given,
// in the portfolio's mockup style. Used to place the console animations in the case study.
import * as React from "react";

export function ScaledFrame({
  children,
  width = 1280,
  height = 800,
  maxWidth = 1040,
}: {
  children: React.ReactNode;
  width?: number;
  height?: number;
  maxWidth?: number;
}) {
  const box = React.useRef<HTMLDivElement>(null);
  const [k, setK] = React.useState(maxWidth / width);
  React.useLayoutEffect(() => {
    const el = box.current;
    if (el == null) return;
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div
      ref={box}
      className="mockup-styler"
      style={{ width: "100%", maxWidth, aspectRatio: `${width} / ${height}`, overflow: "hidden", background: "#fff" }}
    >
      <div style={{ width, height, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}
