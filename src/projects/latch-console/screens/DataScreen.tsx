"use client";

// Data: the workspace file browser (console pages/LatchData) showing the demo workspace, with
// mouse_brain.h5ad selected and the info sidebar open on it.

import * as Icon from "lucide-react";
import * as React from "react";

import { ROOT_ITEMS, SELECTED_FILE } from "../demo";
import { AppShell } from "../shell/AppShell";
import { PageHeader } from "../shell/PageHeader";
import { Button } from "../vendor/components/button";
import { BaseSpaceImport } from "../vendor/components/icons/baseSpaceImport";
import { BucketGcp } from "../vendor/components/icons/bucketGcp";
import { BucketS3 } from "../vendor/components/icons/bucketS3";
import { TableToDots } from "../vendor/components/icons/tableToDots";
import page from "../vendor/pages/LatchData/index.module.css";
import fixes from "./data/fixes.module.css";
import sidebar from "../vendor/components/sidebar/index.module.css";
import { DataSidebar } from "./data/DataSidebar";
import { DataTree, type Node } from "./data/DataTree";

/** The console wraps header buttons in its JSS Tooltip container: a centred flex box. */
const Tip = ({ children, v }: { children: React.ReactNode; v?: string }) => (
  <div style={{ display: "flex", alignItems: "center" }} data-v={v}>
    {children}
  </div>
);

export function DataButtonBar() {
  return (
    <div className={page["button-bar"]} data-v="button-bar">
      <Tip v="tip-search">
        <Button ariaLabel="Search Data" iconLeft={<Icon.Search />} variant="secondary" />
      </Tip>
      <div className={`${page["separator"]} ${fixes["separator"]}`} data-v="separator" />
      <Tip>
        <Button ariaLabel="Create Folder" iconLeft={<Icon.FolderPlus />} variant="secondary" />
      </Tip>
      <div className={`${page["separator"]} ${fixes["separator"]}`} />
      <Tip v="tip-datasets">
        <Button variant="secondary" iconLeft={<TableToDots />}>
          Datasets
        </Button>
      </Tip>
      <Tip>
        <Button variant="secondary" iconLeft={<Icon.Bell />} />
      </Tip>
      <Tip>
        <Button ariaLabel="Import From BaseSpace" iconLeft={<BaseSpaceImport />} variant="secondary" />
      </Tip>
      <Tip>
        <Button ariaLabel="Mount S3 Bucket" iconLeft={<BucketS3 />} variant="secondary" />
      </Tip>
      <Tip>
        <Button ariaLabel="Mount S3 Bucket" iconLeft={<BucketGcp />} variant="secondary" />
      </Tip>
      <div data-v="tip-upload">
        <Button variant="secondary" iconLeft={<Icon.UploadCloud />}>
          Upload
        </Button>
      </div>
    </div>
  );
}

/** The info sidebar, collapsed: only its hover strip and the "info" hinter button show. */
export function CollapsedSidebar() {
  return (
    <div className={`${sidebar["collapse-container"]} ${sidebar["collapsed"]}`} role="button" tabIndex={0} aria-expanded={false}>
      <div className={sidebar["collapse-hover-container"]} />
      <div className={sidebar["container"]}>
        <div className={sidebar["collapse-hinter"]} data-v="sidebar-hinter">
          <Button variant="text" size="tiny" iconLeft={<Icon.Info className="icon" />} />
        </div>
      </div>
    </div>
  );
}

export function DataScreen({ columns }: { columns?: Node[][] }) {
  const cols = columns ?? [
    ROOT_ITEMS.map((x) => ({
      name: x.name,
      kind: x.kind,
      selected: x.name === SELECTED_FILE.name,
      final: x.name === SELECTED_FILE.name,
    })),
  ];
  return (
    <AppShell active="data">
      <div className={page["container"]}>
        <div className={page["work-area"]}>
          <PageHeader title="Data" actions={<DataButtonBar />} />
          <div className={page["fs-container"]}>
            <DataTree columns={cols} className={page["fs"]} />
          </div>
        </div>
        <DataSidebar file={SELECTED_FILE} />
      </div>
    </AppShell>
  );
}
