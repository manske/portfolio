"use client";

// Registry ↔ Data, looped: a Registry file cell holds a reference to a file in Data. In the
// "Mouse brain samples" table the last record's FASTQ R1 cell is empty. The cursor double-clicks
// it (the cell takes focus and its editor opens: components/catalog/input Input → CatalogInput →
// catalogInput/primitives/blob CatalogBlobInput, whose empty cell offers "Associate Data"), clicks
// Associate Data, and the console's Data picker opens (components/ldataSelector
// LDataSelectorModal: the Data page's own tree, components/ldata/tree, with the info sidebar in
// its modal form). The picker opens on the Data page's selection (it shares ldataStorage's
// "selection"), so mouse_brain.h5ad is still selected. The cursor opens the lab's mounted S3 bucket,
// picks the sample's R1 FASTQ and presses Select; the picker closes and the file's chip drops
// into the cell.
//
// Choreography (one lead per beat; the shell, the table and the picker's chrome never move):
//   focus     1.25s  double-click: the cell's focus ring and editor appear (instant, as live)
//   picker    2.66s  Associate Data; the picker scales up from 0.97 as the scrim fades in
//   folder    3.81s  the folder's column opens (a short fade), the sidebar crossfades to it
//   file      5.01s  the FASTQ is selected; the sidebar crossfades to its info
//   select    6.21s  the picker fades out (150ms) and the chip drops into the cell
//   hold      ~3s on the linked cell; at 9.5s the editor and chip fade out, and at 10.1s it loops
// Runs only while on screen. With reduced motion it rests on the linked cell.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { ConsoleRoot } from "../../ConsoleRoot";
import { ROOT_ITEMS, SELECTED_FILE, SELECTED_FILE_EVENTS } from "../../demo";
import { RegistryScreen } from "../../screens/RegistryScreen";
import { Column, type Node, type RowExtra } from "../../screens/data/DataTree";
import jss from "../../screens/data/sidebar.module.css";
import { SequenceFileIcon } from "../../screens/registry/icons";
import j from "../../screens/registry/registry.module.css";
import { Button } from "../../vendor/components/button";
import { Input } from "../../vendor/components/icons/input";
import { Output } from "../../vendor/components/icons/output";
import jb from "../../vendor/components/jellybean/index.module.css";
import tree from "../../vendor/components/ldata/tree/index.module.css";
import modal from "../../vendor/components/newModal/index.module.css";
import info from "../../vendor/components/sidebar/info/index.module.css";
import side from "../../vendor/components/sidebar/index.module.css";
import a from "./registryData.module.css";
import {
  FASTQ_EVENTS,
  FASTQ_FILES,
  FASTQ_FOLDER,
  FASTQ_INFO,
  FOLDER_INFO,
  TARGET_FILE,
  TARGET_ROW,
} from "./registryDataDemo";

const W = 1280;
const H = 800;
/** Animal beside the two FASTQ columns: something the Registry knows that the sample's name
 *  doesn't (which mouse it came from), next to its files. */
const COLUMNS = ["animal", "r1", "r2"];

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  cursorIn: 400,
  toCell: 500,
  dbl1: 1250,
  dbl2: 1440,
  toAssoc: 1800,
  clickAssoc: 2550,
  toFolder: 2950,
  clickFolder: 3700,
  toFile: 4150,
  clickFile: 4900,
  toSelect: 5350,
  clickSelect: 6100,
  reset: 9500,
  loop: 10100,
} as const;
const PRESS = 110;

const CURSOR_START: [number, number] = [980, 560];

/** What's selected in the picker's tree (and so in its sidebar). */
type Pick = "h5ad" | "folder" | "fastq";

type State = {
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  /** Which button is under a press (it gives a little). */
  pressing?: "associate" | "select";
  /** The cell has focus (its ring shows). */
  focused: boolean;
  /** The cell's editor is open. */
  editing: boolean;
  modalOpen: boolean;
  pick: Pick;
  /** The cell holds the FASTQ. */
  linked: boolean;
  /** Its chip has dropped into the editor (a beat after it mounts, so it can fall). */
  landed: boolean;
  /** The loop's reset: the editor and chip fade out. */
  resetting: boolean;
};
const INITIAL: State = {
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  focused: false,
  editing: false,
  modalOpen: false,
  pick: "h5ad",
  linked: false,
  landed: false,
  resetting: false,
};
const FINAL: State = { ...INITIAL, focused: true, editing: true, pick: "fastq", linked: true, landed: true };

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Classic pointer, drawn at 1x; its tip is at (2, 1). */
const Pointer = () => (
  <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden>
    <path
      d="M2 1.5v16.2l4.3-4.1 2.9 6.6 2.7-1.2-2.8-6.4h6z"
      fill="#111"
      stroke="#fff"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

/** The console wraps buttons in its JSS Tooltip container: a centred flex box. */
const Tip = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center" }}>{children}</div>
);

// --- the picker's sidebar (components/sidebar/ldata LDataSidebar, inModal + readonly) ----------
// In the modal it drops the collapse control, Open, Permissions, Access and the Path card.

function KeyValuePair({ k, value }: { k: string; value: string }) {
  return (
    <div className={info["meta-entry"]}>
      <div className={info["key"]}>
        <div className={info["key-text"]}>{k}</div>
      </div>
      <div className={info["value"]}>
        <div className={info["value-text"]}>{value}</div>
      </div>
    </div>
  );
}

type Ev = { kind: "ingress" | "egress"; title: string; ago: string; cause: string; subCause?: string; link?: boolean };

/** components/eventCard, as the Data sidebar draws it. */
function EventCard({ e }: { e: Ev }) {
  return (
    <div className={jss.eventCard}>
      {e.kind === "ingress" ? <Input className="icon" /> : <Output className="icon" />}
      <div className={jss.eventInfo}>
        <div className={jss.eventHeader}>
          {e.title}
          <Tip>
            <div className={jss.eventLine}>{e.ago} ago</div>
          </Tip>
        </div>
        <div className={jss.eventLine}>{e.cause}</div>
        {(e.subCause != null || e.link) && (
          <div className={classNames(jss.eventLine, jss.eventLineLinked)}>
            {e.subCause}
            {e.link && (
              <Button iconLeft={<Icon.ArrowUpRight className="icon" />} variant="link" size="custom" className={jss.eventLink} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Events({ created, last }: { created: Ev; last?: Ev }) {
  return (
    <div className={classNames(info["basic-section"], info["lone-basic-section"])}>
      <div className={jss.eventsGap}>
        <div className={jss.eventsContainer}>
          <div className={jss.eventsTitle}>Creation Event</div>
          <EventCard e={created} />
        </div>
        {last != null && (
          <div className={jss.eventsContainer}>
            <div className={jss.eventsTitle}>
              Last Modified
              <Button variant="link" size="custom" className={jss.seeAll}>
                See Full History »
              </Button>
            </div>
            <EventCard e={last} />
          </div>
        )}
      </div>
    </div>
  );
}

type FileInfo = { name: string; size: string; dataId: string; versionId: string; created: string; contentType: string };

function PickerSidebar({ title, description, children }: { title: string; description: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={side["collapse-container"]} role="button" tabIndex={0} aria-expanded>
      <div className={side["container"]}>
        <div className={side["data-container"]}>
          <div className={side["data-layout-container"]}>
            <div className={side["title-container"]}>
              <div className={side["title"]}>{title}</div>
              <div className={side["description"]}>
                <div className={jss.description}>{description}</div>
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

const FileSidebar = ({ file, events }: { file: FileInfo; events: { created: Ev; last?: Ev } }) => (
  <PickerSidebar title={file.name} description={`File, ${file.size}`}>
    <div className={classNames(info["basic-section"], info["lone-basic-section"], jss.metadata)}>
      <KeyValuePair k="Data Id" value={file.dataId} />
      <KeyValuePair k="Version Id" value={file.versionId} />
      <KeyValuePair k="Creation Time" value={file.created} />
      <KeyValuePair k="Data Type" value={file.contentType} />
    </div>
    <Events {...events} />
  </PickerSidebar>
);

const FolderSidebar = () => (
  <PickerSidebar
    title={FOLDER_INFO.name}
    description={
      <>
        {/* components/ldata/utils: a mounted bucket's root is a "Mount Root", not a Folder. */}
        Mount Root, {FOLDER_INFO.items} items
        <Button variant="link" size="tiny">
          Calculate Size
        </Button>
      </>
    }
  >
    <div className={classNames(info["basic-section"], info["lone-basic-section"], jss.metadata)}>
      <KeyValuePair k="Data Id" value={FOLDER_INFO.dataId} />
    </div>
  </PickerSidebar>
);

// --- the picker's tree -------------------------------------------------------------------------

/** Columns after the first have no "Shared with Me" row above them: rows start 6px down
 *  (ldata/column rowOffsetTop), not under it as DataTree's first column places them. */
const ROW_H = 29;
const NEXT_COLUMN_TOP = 6;

export function RegistryDataAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
  /** A point on an element, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const point = React.useCallback((sel: string, fx = 0.5, fy = 0.5, dx = 0, dy = 0): [number, number] | null => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const box = el.getBoundingClientRect();
    const k = box.width / W || 1;
    const r = t.getBoundingClientRect();
    return [
      Math.round((r.left - box.left + r.width * fx) / k + dx),
      Math.round((r.top - box.top + r.height * fy) / k + dy),
    ];
  }, []);

  // The loop, only while the frame is on screen.
  React.useEffect(() => {
    if (reduced) {
      setS(FINAL);
      return;
    }
    const el = frame.current;
    if (el == null) return;
    let timers: number[] = [];
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    const moveTo = (sel: string, fx?: number, fy?: number, dx?: number, dy?: number) => {
      const p = point(sel, fx, fy, dx, dy);
      if (p != null) set({ cursor: p });
    };
    const click = (ms: number, then: Partial<State>, pressing?: State["pressing"]) => {
      at(ms, () => set({ pressed: true, pressing }));
      at(ms + PRESS, () => set({ pressed: false, pressing: undefined, ...then }));
    };
    const cycle = () => {
      at(T.cursorIn, () => set({ cursorShown: true }));
      // Double-click the empty cell: the first click focuses it, the second opens its editor.
      at(T.toCell, () => moveTo("[data-anim=target-slot]", 0.62, 0.5));
      click(T.dbl1, { focused: true });
      click(T.dbl2, { editing: true });
      at(T.toAssoc, () => moveTo("[data-anim=associate]", 0.45, 0.55));
      click(T.clickAssoc, { modalOpen: true }, "associate");
      // The picker: open the folder, pick the FASTQ, Select.
      at(T.toFolder, () => moveTo("[data-anim=folder-row]", 0, 0.5, 92));
      click(T.clickFolder, { pick: "folder" });
      at(T.toFile, () => moveTo("[data-anim=fastq-row]", 0, 0.5, 118));
      click(T.clickFile, { pick: "fastq" });
      at(T.toSelect, () => moveTo("[data-anim=select]", 0.5, 0.5, 0, 2));
      click(T.clickSelect, { modalOpen: false, linked: true, cursorShown: false }, "select");
      at(T.clickSelect + PRESS + 30, () => set({ landed: true }));
      // Hold, then the cell goes back to empty (and the cursor home, out of sight).
      at(T.reset, () => set({ resetting: true, focused: false, cursor: CURSOR_START }));
      at(T.loop, () => {
        timers = [];
        setS(INITIAL);
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
    };
  }, [reduced, point]);

  const isTarget = (row: number, read: 1 | 2) => row === TARGET_ROW && read === 1;

  // The picker's tree: the Data page's top level, then the folder once it's opened.
  const rootNodes: Node[] = ROOT_ITEMS.map((x) => {
    const on = (s.pick === "h5ad" && x.name === SELECTED_FILE.name) || (s.pick !== "h5ad" && x.name === FASTQ_FOLDER);
    // The last selected node is the "final" one (solid accent); the folder goes grey once a
    // file inside it is picked.
    return { name: x.name, kind: x.kind, selected: on, final: on && s.pick !== "fastq" };
  });
  const rootExtra: RowExtra = (n) => (n.name === FASTQ_FOLDER ? { attrs: { "data-anim": "folder-row" } } : undefined);
  const folderNodes: Node[] = FASTQ_FILES.map((name) => {
    const on = s.pick === "fastq" && name === TARGET_FILE;
    return { name, kind: "file", selected: on, final: on };
  });
  const folderExtra: RowExtra = (n, i) => ({
    style: { top: NEXT_COLUMN_TOP + i * ROW_H },
    attrs: n.name === TARGET_FILE ? { "data-anim": "fastq-row" } : undefined,
  });
  const [cx, cy] = s.cursor;

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={a.frame}>
        <RegistryScreen
          // Metadata the name doesn't carry next to the files (design change, Nathan 2026-11-28):
          // Animal, FASTQ R1, FASTQ R2, not the console's full column order
          // (which put Strandedness beside the files once scrolled).
          columns={COLUMNS}
          fileCell={(bean, { row, read }) =>
            isTarget(row, read) ? (
              <div
                className={a.slot}
                data-anim="target-slot"
                data-filled={String(s.linked)}
                data-resetting={String(s.resetting)}
              >
                {bean}
              </div>
            ) : (
              bean
            )
          }
          cellHighlighter={({ row, key }) =>
            row === TARGET_ROW && key === "r1" ? (
              <div
                className={classNames(j.highlighterContainer_468, a.focus)}
                data-shown={String(s.focused)}
                data-editing={String(s.editing)}
              >
                <div className={classNames(j.highlighter_469, a.highlighter)} />
                <div className={a.editor}>
                  <div className={a.memberContainer}>
                    {s.linked ? (
                      <div key="card" className={classNames(a.cardWrapper, a.card)} data-landed={String(s.landed)}>
                        <div className={classNames(jb["bean"], jb["primary"], jb["has-hover"], a.blobComponent)}>
                          <SequenceFileIcon />
                          <span className={a.inlineFileText}>{TARGET_FILE}</span>
                          <Button variant="text" size="tiny" dangerOnHover className={a.remove} iconLeft={<Icon.X />} ariaLabel="Remove" />
                        </div>
                      </div>
                    ) : (
                      <div key="associate" data-anim="associate" data-pressed={String(s.pressing === "associate")}>
                        <Button variant="text" size="tiny" iconLeft={<Icon.Plus className="icon" />}>
                          Associate Data
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : undefined
          }
        />

        {/* The Data picker (newModal Modal with no title: LDataSelector draws its own rows). */}
        <div className={classNames(modal["overlay"], a.overlay)} style={{ display: "flex" }} data-open={String(s.modalOpen)}>
          <div className={classNames(modal["modal"], a.selectorModal)} role="dialog" aria-label="Select data">
            <div className={classNames(modal["modal-vert-flow"], a.vert)}>
              <div className={modal["children-container"]}>
                <div className={a.modalContent}>
                  <div className={a.container}>
                    <div className={a.topButtonRow}>
                      <div className={a.subControlsRow} />
                      <div className={a.subControlsRow}>
                        <Tip>
                          <Button ariaLabel="Search Data" iconLeft={<Icon.Search className="icon" />} variant="secondary" />
                        </Tip>
                        <Tip>
                          <Button ariaLabel="Create Folder" iconLeft={<Icon.FolderPlus className="icon" />} variant="secondary" />
                        </Tip>
                        <Button ariaLabel="Upload Data" iconLeft={<Icon.UploadCloud className="icon" />} variant="secondary">
                          Upload Files
                        </Button>
                        <Button ariaLabel="Close Modal" iconLeft={<Icon.X className="icon" />} variant="text" />
                      </div>
                    </div>
                    <div className={a.body}>
                      <div className={a.ldataContainer}>
                        <div
                          className={classNames(tree["container"], a.ldataTree)}
                          style={{ "--ldata-row-height": 29 } as React.CSSProperties}
                        >
                          <div className={tree["first-column"]}>
                            <Column nodes={rootNodes} rowExtra={rootExtra} />
                          </div>
                          {s.pick !== "h5ad" && <Column nodes={folderNodes} rowExtra={folderExtra} v="picker-col1" />}
                          <div className={tree["last-column-padder"]} />
                        </div>
                      </div>
                      <div className={a.sidebarStack}>
                        <div className={a.swap} data-shown={String(s.pick === "h5ad")}>
                          <FileSidebar file={SELECTED_FILE} events={SELECTED_FILE_EVENTS} />
                        </div>
                        <div className={classNames(a.swap, a.sidebarOver)} data-shown={String(s.pick === "folder")}>
                          <FolderSidebar />
                        </div>
                        <div className={classNames(a.swap, a.sidebarOver)} data-shown={String(s.pick === "fastq")}>
                          <FileSidebar file={FASTQ_INFO} events={FASTQ_EVENTS} />
                        </div>
                      </div>
                    </div>
                    <div className={a.controlsRow}>
                      <div className={a.subControlsRow} />
                      <div className={a.subControlsRow}>
                        <Button variant="secondary" size="md">
                          Cancel
                        </Button>
                        <div data-anim="select" data-pressed={String(s.pressing === "select")}>
                          <Button size="md">Select</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          className={a.cursor}
          data-shown={String(s.cursorShown)}
          data-pressed={String(s.pressed)}
          style={{ transform: `translate(${cx - 2}px, ${cy - 1}px)` }}
          aria-hidden
        >
          <Pointer />
        </div>
      </div>
    </ConsoleRoot>
  );
}
