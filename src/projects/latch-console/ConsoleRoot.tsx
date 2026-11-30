"use client";

// Root for every LatchBio console replica. Loads the console's own fonts (Inter Variable, Roboto
// Mono) and its tokens + base styles, scoped under `.lc` by scripts/sync-console-styles.mjs.
// `.lc` stands in for the console's html/body/#root/#app, so children render as in the app.

import "@fontsource-variable/inter";
import "@fontsource/roboto-mono/index.css";
import "./styles/guard.css";
import "./styles/console.css";
import "./styles/overrides.css";

import * as React from "react";

export function ConsoleRoot({
  children,
  width,
  height,
  className,
}: {
  children: React.ReactNode;
  /** Fixed app size in px (the console laid out as at this window size). */
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <div className={`lc ${className ?? ""}`} style={{ width, height, overflow: "hidden" }}>
      {children}
    </div>
  );
}
