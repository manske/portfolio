"use client";

import { NotebookBridge } from "../notebook/NotebookBridge";
import { ViewerReplica } from "../viewer/ViewerReplica";

export function H5adCaseStudy() {
  return (
    <div style={{ display: "grid", gap: 48 }}>
      <ViewerReplica />
      <NotebookBridge />
    </div>
  );
}
