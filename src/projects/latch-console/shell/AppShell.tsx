// The console's app layout: the nav rail, then the page. (The console sets this up in app.tsx
// with JSS: a full-height flex row.)
import * as React from "react";

import { Navbar, type Section } from "./Navbar";

export function AppShell({ active, children }: { active: Section; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }} data-v="app">
      <Navbar active={active} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, height: "100%" }}>{children}</div>
    </div>
  );
}
