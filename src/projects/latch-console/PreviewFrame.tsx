// The console replicas at the live console's window size (1280×800), for the TEMPORARY preview
// routes under src/app/bb-preview/console/<screen>/ that scripts/console-verify loads.
import * as React from "react";

import { ConsoleRoot } from "./ConsoleRoot";

export function PreviewFrame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#fff" }}>
      <ConsoleRoot width={1280} height={800}>
        {children}
      </ConsoleRoot>
    </div>
  );
}
