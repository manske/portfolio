"use client";

// Data, with a file open: the console's file viewer page (pages/LDataFileViewer) showing a demo
// BAM in IGV on Snap25. Back link, then the IGV viewer (screens/data/IgvViewer).

import * as Icon from "lucide-react";
import * as React from "react";

import { bam, SAMPLES } from "../demo";
import { AppShell } from "../shell/AppShell";
import nav from "../vendor/components/pageNavbar/index.module.css";
import { IgvViewer } from "./data/IgvViewer";

/** pages/LDataFileViewer's JSS: a flex row filling the page, its work area a flex column. */
const container: React.CSSProperties = {
  height: "100%",
  overflow: "auto",
  display: "flex",
  flexGrow: 1,
};
const workArea: React.CSSProperties = {
  flexGrow: 1,
  flexShrink: 1,
  minWidth: 0,
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
};

export function DataIgvScreen() {
  return (
    <AppShell active="data">
      <DataIgvPage />
    </AppShell>
  );
}

/** The file viewer page itself, without the app shell. */
export function DataIgvPage({
  onIgvReady,
  referenceLabel,
}: {
  onIgvReady?: (root: ShadowRoot) => void;
  referenceLabel?: string;
}) {
  return (
    <div style={container}>
      <div style={workArea}>
        {/* PageNavbar with only a back link; the page's JSS header sets padding-top 16px. */}
        <div
          className={nav["container"]}
          style={{ paddingTop: 16 }}
          data-v="viewer-header"
        >
          <div className={nav["back-button-container"]}>
            <a
              className={`nolh ${nav["back-link"]} ${nav["element"]}`}
              data-v="back-link"
            >
              <Icon.ChevronLeft />
              Data
            </a>
          </div>
        </div>
        <IgvViewer fileName={bam(SAMPLES[0].id)} onReady={onIgvReady} referenceLabel={referenceLabel} />
      </div>
    </div>
  );
}
