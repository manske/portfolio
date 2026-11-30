"use client";

// Registry: a sample table (console pages/Catalog + components/catalog/catalogTableGrid), with the
// project tree on the left, the table title and toolbar, and the grid of typed columns. Markup
// follows the live page; styles are the console's CSS modules (vendored) plus its JSS, compiled
// (registry/registry.module.css). Data is the shared demo project.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { REGISTRY_TABLE, SAMPLES, fastq, type RegistryRecord } from "../demo";
import { AppShell } from "../shell/AppShell";
import { Button } from "../vendor/components/button";
import cb from "../vendor/components/checkbox/index.module.css";
import dd from "../vendor/components/dropdown/index.module.css";
import fi from "../vendor/components/formInput/index.module.css";
import jb from "../vendor/components/jellybean/index.module.css";
import nav from "../vendor/components/pageNavbar/index.module.css";
import rz from "../vendor/components/resizeContainer/index.module.css";
import sb from "../vendor/components/sidebar/index.module.css";
import tr from "../vendor/components/tree/index.module.css";
import { BenchlingIcon, ProjectIcon, SelectIcon, SequenceFileIcon, TableIcon } from "./registry/icons";
import { tertiaryColorsCssVarArray } from "../vendor/css/tertiaryColors";
import { stringToHash } from "../vendor/utils/stringToHash";
import j from "./registry/registry.module.css";

const COL_W = 224;
const ROW_H = 34;
const LINE = "rgb(223, 225, 230)";

type Col = { key: string; name: string; icon: React.ReactNode };
// The primary "Name" column (fingerprint) is pinned left; the rest scroll. Icons per type follow
// catalogPrimitiveTypeIcons: string AlignLeft, integer Hash, enum Select, blob File.
const ALL_COLS: Col[] = [
  { key: "region", name: "Region", icon: <SelectIcon /> },
  { key: "replicate", name: "Replicate", icon: <Icon.Hash className="icon" /> },
  { key: "animal", name: "Animal", icon: <SelectIcon /> },
  { key: "rin", name: "RIN", icon: <Icon.Hash className="icon" /> },
  { key: "r1", name: "FASTQ R1", icon: <Icon.File className="icon" /> },
  { key: "r2", name: "FASTQ R2", icon: <Icon.File className="icon" /> },
  { key: "strandedness", name: "Strandedness", icon: <SelectIcon /> },
  // Only in the Registry component's own loop (its records carry them).
  { key: "sex", name: "Sex", icon: <SelectIcon /> },
  { key: "age", name: "Age (weeks)", icon: <Icon.Hash className="icon" /> },
  { key: "batch", name: "Sequencing batch", icon: <SelectIcon /> },
  { key: "assay", name: "Assay", icon: <SelectIcon /> },
];

const PROJECTS: { name: string; color: string; tables?: string[] }[] = [
  { name: "Mouse brain study", color: "#AE7EFC", tables: ["RNA-seq runs", REGISTRY_TABLE] },
  { name: "Visium sections", color: "#04672C" },
  { name: "Reference genomes", color: "#F56D58" },
  { name: "Antibody panels", color: "#529CE1" },
  { name: "Plasmid library", color: "#B84667" },
];

/** The column and row rules the grid paints as background gradients (as the console does). */
const vLines = (n: number, from = 0) =>
  Array.from({ length: n }, (_, i) => {
    const x = from + i * COL_W;
    return `transparent ${x - 1}px, ${LINE} ${x - 1}px, ${LINE} ${x}px, transparent ${x}px`;
  }).join(", ");
const hLine = `linear-gradient(transparent 0px, transparent ${ROW_H - 1}px, ${LINE} ${ROW_H - 1}px)`;

const Checkbox = () => (
  <div className={cb["wrapper"]}>
    <div tabIndex={0} role="checkbox" aria-checked="false" className={classNames(cb["container"], cb["sm"])}>
      <div className={classNames(cb["button"], cb["un-checked"])} />
    </div>
  </div>
);

const CellShell = ({
  children,
  style,
  v,
  highlighter,
  attrs,
}: {
  children?: React.ReactNode;
  style?: React.CSSProperties;
  v?: string;
  /** Extra attributes (the row hooks an animation styles). */
  attrs?: Record<string, string>;
  /** Stands in for the cell's (hidden) focus highlighter, e.g. a focused cell with its editor. */
  highlighter?: React.ReactNode;
}) => (
  <div className={classNames(j.cell_311, j.container_463)} role="button" tabIndex={0} style={style} data-v={v} {...attrs}>
    <div className={j.searchMatchHighlight_472} />
    {highlighter ?? (
      <div className={classNames(j.highlighterContainer_468, j.noHighlight_481)}>
        <div className={j.highlighter_469} />
      </div>
    )}
    <div className={j.value_475}>{children}</div>
  </div>
);

const TextValue = ({ children }: { children: React.ReactNode }) => (
  <div className={classNames(j.textValue_478, j.ellipsis_477)}>{children}</div>
);

/** The demo's enum values get set colours (design change, Nathan 2026-11-27): distinct per value
 *  and never a red. Anything else falls back to the console's hash. */
const ENUM_COLOR: Record<string, string> = {
  Cortex: "meen-mint",
  Hippocampus: "azum-purple",
  Thalamus: "crema-orange",
  M01: "maxa-blue",
  M02: "sunflower-yellow",
  auto: "old-lavender",
  // The Registry loop's extra records and columns (design change, Nathan 2026-11-29).
  Striatum: "bebean-green",
  Cerebellum: "baby-pink",
  M03: "vintage-blue",
  M04: "old-lavender",
  Male: "azum-purple",
  Female: "meya-blue",
  B1: "basic-green",
  B2: "duffy-blue",
  "Bulk RNA-seq": "duffy-blue",
  "snRNA-seq": "crema-orange",
  "ATAC-seq": "meya-blue",
};

/** catalog/input enumElement: an enum value is a JellyBean coloured from its text
 *  (catalogInput/utils stringToColorCssVar), not plain text. Its border uses the colour's 300 step
 *  (live: 400) so it weighs the same as a file chip's (--accent-border, primary-300). */
export const EnumBean = ({ text }: { text: string }) => {
  const color =
    ENUM_COLOR[text] ?? tertiaryColorsCssVarArray[stringToHash(text) % tertiaryColorsCssVarArray.length]!;
  return (
    <div
      className={classNames(jb["bean"], jb[color])}
      style={{ "--jellybean-border-color": `var(--color-${color}-300)` } as React.CSSProperties}
    >
      <div style={{ overflow: "hidden" }}>
        <div className={j.ellipsis_477}>{text}</div>
      </div>
    </div>
  );
};

const FileBean = ({ name, v }: { name: string; v?: string }) => (
  <div className={classNames(jb["bean"], jb["primary"])} data-v={v}>
    <SequenceFileIcon />
    <div className={j.textContainer_485}>
      <div className={j.text_486}>{name}</div>
    </div>
  </div>
);

const ColumnHeader = ({ col, style, v }: { col: { name: string; icon: React.ReactNode }; style?: React.CSSProperties; v?: string }) => (
  <div className={classNames(j.sampleGridHeader_331, j.headerBaseStyling_330)} style={style} data-v={v}>
    <div className={j.borderRight_354} />
    <div className={classNames(j.container_149, j.center_151, j.tooltipContainer_334, j.iconContainer_335)}>
      {col.icon}
      <span className={j.displayNameOverflow_345}>{col.name}</span>
    </div>
    <div className={j.pushdown_336} />
    <div className={dd["portal-container"]}>
      <Button variant="text" size="tiny" className={j.dropdownButton_338} iconLeft={<Icon.Ellipsis className="icon" />} />
    </div>
    <div className={j.resizeDragArea_339} />
  </div>
);

function TreeProject({ name, color, tables }: (typeof PROJECTS)[number]) {
  const open = tables != null;
  return (
    <div>
      <div className={classNames(tr["tree-item"], tr["md"])} data-v={open ? "tree-project" : undefined}>
        <Button variant="link" size="custom" className={tr["expand-button"]} iconLeft={
          <div className={classNames(tr["expand-button-chevron"], tr["show-on-hover"], { [tr["rotate-chevron"]]: open })}>
            <Icon.ChevronRight />
          </div>
        } />
        <div className={tr["flex-fill"]}>
          <div className={classNames(tr["item-icon"], tr["plain-icon"])}>
            <ProjectIcon color={color} className={j.iconShadow_256} />
          </div>
          <div className={tr["node-name"]} title={name}>
            <span>{name}</span>
          </div>
        </div>
        <div className={tr["show-on-hover"]}>
          <div className={dd["portal-container"]}>
            <Button variant="text" size="tiny" iconLeft={<Icon.Ellipsis className="icon" />} />
          </div>
        </div>
        <div className={classNames(j.container_149, j.center_151)}>
          <Button variant="link" size="tiny" iconLeft={<Icon.CirclePlus className="icon" />} />
        </div>
      </div>
      {open && (
        <div className={tr["children-container"]}>
          <div className={j.experimentListContainer_142}>
            {tables.map((t) => (
              <div
                key={t}
                className={classNames(tr["tree-item"], tr["sub-tree-item"], tr["sm"], {
                  [tr["selected"]]: t === REGISTRY_TABLE,
                  [j.treeSelected]: t === REGISTRY_TABLE,
                })}
                data-v={t === REGISTRY_TABLE ? "tree-table" : undefined}
              >
                <div className={classNames(tr["item-icon"], tr["plain-icon"])}>
                  <TableIcon />
                </div>
                <div className={tr["flex-fill"]}>
                  <div className={tr["node-name"]} title={t}>
                    <span>{t}</span>
                  </div>
                  <div className={tr["show-on-hover"]}>
                    <div className={dd["portal-container"]}>
                      <Button variant="text" size="tiny" iconLeft={<Icon.Ellipsis />} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Optional hooks for an animation to drive the table (none of them change the default rendering). */
export type RegistryScreenProps = {
  /** Extra class and attributes on every part of the record rows (the pinned name column, the cell
   *  grid, the right-hand row rules and the add-row strip under them), so they can enter as one. */
  rows?: { className?: string; attrs?: Record<string, string> };
  /** Wraps each file cell's chip (e.g. to stand the console's loading spinner in for it). */
  fileCell?: (bean: React.ReactNode, at: { row: number; read: 1 | 2 }) => React.ReactNode;
  /** Replaces a grid cell's focus highlighter (by row and column key: region, replicate,
   *  animal, rin, r1, r2, strandedness). Return undefined to keep the default (hidden) one. */
  cellHighlighter?: (at: { row: number; key: string }) => React.ReactNode;
  /** The grid's horizontal scroll (px). It's a native scroller: the Sample column stays pinned. */
  scrollLeft?: number;
  /** Which columns to show after the pinned Sample column, in order (by key: region, replicate,
   *  animal, rin, r1, r2, strandedness, sex, age, batch). Defaults to the console's seven. */
  columns?: string[];
  /** The table's records. Defaults to the shared six SAMPLES. */
  records?: readonly RegistryRecord[];
  /** Records fading out (a filter excludes them; they keep their place while they go). */
  dimmed?: ReadonlySet<string>;
  /** Records a filter has removed: the rest close up. */
  removed?: ReadonlySet<string>;
  /** The record count in the title. Defaults to the number of records. */
  recordCount?: number;
  /** The filter toolbar's state, for an animation to drive (catalogFilter + its card). */
  filter?: RegistryFilterUi;
};

/** catalogFilter: the "+ Filter" column menu, and one filter card (its chip and its dropdown). */
export type RegistryFilterUi = {
  /** The "+ Filter" menu of columns is open. */
  addOpen?: boolean;
  /** The column row the cursor is on in that menu (by key). */
  addHover?: string;
  /** A filter on one column: its chip, and its dropdown (operator + value) when open. The value
   *  is a select of the column's values (`options`), open while `selectOpen`, with the cursor on
   *  `optionHover`. */
  card?: {
    column: string;
    value: string;
    open: boolean;
    options?: string[];
    selectOpen?: boolean;
    optionHover?: string;
  };
};

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const cellValue = (
  s: RegistryRecord,
  key: string,
  row: number,
  fileCell: RegistryScreenProps["fileCell"],
): React.ReactNode => {
  const file = (read: 1 | 2, bean: React.ReactNode) => (fileCell == null ? bean : fileCell(bean, { row, read }));
  switch (key) {
    case "region":
      return <EnumBean text={s.region} />;
    case "replicate":
      return <TextValue>{s.replicate}</TextValue>;
    case "animal":
      return <EnumBean text={s.animal} />;
    case "rin":
      return <TextValue>{s.rin.toFixed(1)}</TextValue>;
    case "r1":
      return file(1, <FileBean name={fastq(s.id, 1)} v={row === 0 ? "file-bean" : undefined} />);
    case "r2":
      return file(2, <FileBean name={fastq(s.id, 2)} />);
    case "strandedness":
      return <EnumBean text="auto" />;
    case "sex":
      return s.sex == null ? null : <EnumBean text={s.sex} />;
    case "age":
      return s.age == null ? null : <TextValue>{s.age}</TextValue>;
    case "batch":
      return s.batch == null ? null : <EnumBean text={s.batch} />;
    case "assay":
      return s.assay == null ? null : <EnumBean text={s.assay} />;
  }
};

/** A column's name and icon, the pinned Sample column included (for the filter menu and chip). */
const colInfo = (key: string) =>
  key === "name" ? { name: "Sample", icon: <Icon.FingerprintPattern className="icon" /> } : ALL_COLS.find((c) => c.key === key);

/** The console's dropdown panel (components/dropdown), placed under its control. */
const DropdownPanel = ({ children, v, style }: { children: React.ReactNode; v?: string; style?: React.CSSProperties }) => (
  <div
    className={classNames(dd["container"], dd["visible"])}
    data-anim={v}
    style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 200, ...style }}
  >
    {children}
  </div>
);

/** The filter toolbar (also the Registry picker's, in the Registry → Workflows loop). */
export function FilterToolbar({ ui, columns }: { ui?: RegistryFilterUi; columns: string[] }) {
  const card = ui?.card;
  const info = card == null ? undefined : colInfo(card.column);
  // catalogFilter/card jellybeanFlavor: ghost until it has a value, primary while open.
  const flavor = card == null ? "neutral" : card.value === "" ? "ghost" : card.open ? "primary" : "neutral";
  return (
    <div className={j.filterCardContainer_306} style={{ overflow: "visible" }}>
      {card != null && info != null && (
        <div style={{ position: "relative" }}>
          <div
            className={classNames(jb["bean"], jb[flavor], j.filterJelly)}
            data-anim="filter-chip"
            data-open={String(card.open)}
          >
            {info.icon}
            {card.value === "" ? info.name : `${info.name}: ${card.value}`}
            <Icon.ChevronDown />
          </div>
          {/* overflow visible: the value select's list opens out of this panel. */}
          <DropdownPanel v="filter-card" style={{ opacity: card.open ? 1 : 0, minWidth: 248, overflow: "visible", maxHeight: "none" }}>
            {/* catalogFilter/card: the column, its operator, remove; then the value.
                Design change (Nathan, 2026-11-29): an enum column filters with "is" and a select
                of its values; live, enums filter as text ("contains" and a text input). */}
            <div className={j.filterDropdown}>
              <div className={j.filterRow}>
                {info.name}
                <Button size="tiny" variant="text" iconRight={<Icon.ChevronDown />}>
                  is
                </Button>
                <div className="pushdown" />
                <Button size="tiny" variant="text" danger iconLeft={<Icon.Trash2 />} />
              </div>
              <div className={j.filterRow} style={{ position: "relative" }}>
                <div
                  className={classNames(fi["input-container"], fi["sm"], j.filterSelect)}
                  data-anim="filter-select"
                  data-open={String(card.selectOpen ?? false)}
                >
                  {card.value === "" ? (
                    <span className={j.filterSelectPlaceholder}>Select a value</span>
                  ) : (
                    <EnumBean text={card.value} />
                  )}
                  <div className="pushdown" />
                  <Icon.ChevronDown className="icon" />
                </div>
                <DropdownPanel v="filter-options" style={{ opacity: card.selectOpen ? 1 : 0, minWidth: "100%" }}>
                  {(card.options ?? []).map((o) => (
                    <div
                      key={o}
                      className={dd["option-row"]}
                      data-anim={`filter-option-${o}`}
                      data-hover={String(card.optionHover === o)}
                    >
                      <div className={dd["row-sub-container"]}>
                        <div className={dd["check-icon-placeholder"]} />
                        <EnumBean text={o} />
                      </div>
                    </div>
                  ))}
                </DropdownPanel>
              </div>
            </div>
          </DropdownPanel>
        </div>
      )}
      <div style={{ position: "relative" }}>
        <div className={dd["portal-container"]}>
          <div className={classNames(jb["bean"], jb["neutral"], jb["has-hover"], j.addFilterButton_307)} data-anim="add-filter">
            <Icon.CirclePlus />
            Filter
          </div>
        </div>
        <DropdownPanel v="add-filter-menu" style={{ opacity: ui?.addOpen ? 1 : 0, minWidth: 200 }}>
          {["name", ...columns].map((k) => {
            const c = colInfo(k);
            if (c == null) return null;
            return (
              <div
                key={k}
                className={dd["option-row"]}
                data-anim={`add-filter-${k}`}
                data-hover={String(ui?.addHover === k)}
              >
                <div className={dd["row-sub-container"]}>
                  <div className={dd["check-icon-placeholder"]} />
                  <div className={dd["icon-container"]}>{c.icon}</div>
                  {c.name}
                </div>
              </div>
            );
          })}
        </DropdownPanel>
      </div>
    </div>
  );
}

export function RegistryScreen({
  rows: rowsAnim,
  fileCell,
  cellHighlighter,
  scrollLeft,
  columns,
  records = SAMPLES,
  dimmed,
  removed,
  recordCount,
  filter,
}: RegistryScreenProps = {}) {
  const COLS = columns == null ? ALL_COLS : columns.map((k) => ALL_COLS.find((c) => c.key === k)!).filter(Boolean);
  const table = React.useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    if (scrollLeft != null && table.current != null) table.current.scrollLeft = scrollLeft;
  }, [scrollLeft]);
  const shown = removed == null ? records : records.filter((x) => !removed.has(x.id));
  const rows = shown.length;
  /** Hooks on every part of a record's row, for an animation to move or fade it. */
  const rowAttrs = (id: string) => ({ "data-reg-row": id, "data-dimmed": String(dimmed?.has(id) ?? false) });
  const contentW = COLS.length * COL_W;
  const allLines = `linear-gradient(to right, transparent 0px, ${vLines(COLS.length + 1)}), ${hLine}`;

  return (
    <AppShell active="registry">
      <div className={j.container_89} data-anim="page">
        <div className={j.main_90}>
          {/* Page header: title, the "learn" button, Benchling Data Sync. */}
          <div className={nav["container"]} data-v="page-header">
            <div className={nav["topbar"]}>
              <div className={nav["title-container"]}>
                <div className={nav["title"]} data-v="page-title">
                  Data Registry
                </div>
              </div>
              <div className="pushdown" />
              <div className={nav["extra-nav-row"]}>
                <Button variant="text" size="sm" iconLeft={<BenchlingIcon />}>
                  Benchling Data Sync
                </Button>
              </div>
            </div>
          </div>

          <div className={j.workArea_93}>
            {/* Project tree. */}
            <div className={classNames(j.sideNavbar_106, j.gridL_96, j.gridElement_95)}>
              <div className={classNames(j.sideNavbarContainer_111, rz["resize-container"], rz["left-right"], rz["right-drag-area"])}>
                <div className={j.resizeSubContainer_112} style={{ width: 164 }}>
                  <div className={j.toolbar_100}>
                    {/* Design change (Nathan, 2026-11-28): the console's ghost button (its "secondary"
                        variant, outlined) rather than a text button, so it reads as an action. */}
                    <Button variant="secondary" size="tiny" iconLeft={<Icon.Plus className="icon" />}>
                      New Project
                    </Button>
                    <div className={j.pushdown_104} />
                    <div className={classNames(j.container_149, j.center_151)}>
                      <Button variant="text" size="tiny" iconLeft={<Icon.PanelLeftClose />} />
                    </div>
                  </div>
                  <div className={j.projectsList_113}>
                    {PROJECTS.map((p) => (
                      <TreeProject key={p.name} {...p} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Table title, actions, view and filter toolbar. */}
            <div className={classNames(j.gridUR_97, j.gridElement_95)}>
              <div className={j.toolbar_100}>
                <div className={j.spaceBetweenContainer_99}>
                  <div className={j.tableTitleContainer_103} data-v="table-title">
                    <TableIcon />
                    <span>{REGISTRY_TABLE}</span>
                    <span className={j.detailText_147} data-v="record-count">
                      {recordCount ?? records.length} Records
                    </span>
                  </div>
                  <div className={j.buttons_105}>
                    <div className={dd["portal-container"]}>
                      <Button variant="text" size="sm" iconLeft={<Icon.Download />}>
                        Export
                      </Button>
                    </div>
                    <div className={dd["portal-container"]}>
                      <Button variant="text" size="sm" iconLeft={<Icon.Import />}>
                        Import
                      </Button>
                    </div>
                    <Button variant="secondary" size="sm" iconLeft={<Icon.Plus className="icon" />}>
                      Record
                    </Button>
                  </div>
                </div>
              </div>
              <div className={j.subToolbarContainer_101}>
                <div className={j.toolbar_305}>
                  <div className={j.subButtonRow_303}>
                    <Button variant="text" size="tiny" pressed>
                      All
                    </Button>
                    <div className={classNames(j.container_149, j.center_151)}>
                      <Button variant="text" size="tiny" iconLeft={<Icon.Plus />} />
                    </div>
                    <div className={j.tick_304} />
                  </div>
                  <div className={j.subButtonRow_303}>
                    <div className={classNames(j.container_149, j.center_151)}>
                      <Button variant="link" size="tiny" pressed iconLeft={<Icon.Funnel />}>
                        Filter
                      </Button>
                    </div>
                    <Button variant="link" size="tiny" iconLeft={<Icon.Search />} />
                  </div>
                </div>
                <div className={j.toolbar_305}>
                  <FilterToolbar ui={filter} columns={COLS.map((c) => c.key)} />
                  <div className={j.pushdown_301} />
                  <div className={j.subButtonRow_303} />
                </div>
              </div>
            </div>

            {/* The grid. */}
            <div className={classNames(j.gridLR_98, j.gridElement_95, j.sampleGridContainer_118)}>
              <div ref={table} className={j.container_309} style={{ paddingRight: "var(--page-gutter)" }} data-v="table">
                <div className={classNames(j.topLeftContainer_319, j.topContainerBase_317)}>
                  <div className={j.checkboxCell_313}>
                    <Checkbox />
                  </div>
                  <ColumnHeader col={{ name: "Sample", icon: <Icon.FingerprintPattern className="icon" /> }} style={{ width: COL_W }} v="header-name" />
                </div>
                <div className={classNames(j.topContainer_318, j.topContainerBase_317)} style={{ width: contentW }}>
                  {COLS.map((c, i) => (
                    <ColumnHeader
                      key={c.key}
                      col={c}
                      style={{ position: "absolute", left: i * COL_W, width: COL_W }}
                      v={i === 0 ? "header-cell" : i === 3 ? "header-file" : undefined}
                    />
                  ))}
                </div>
                <div className={classNames(j.topRightContainer_320, j.topContainerBase_317)} style={{ right: "calc(var(--page-gutter) * -1)" }}>
                  <div className={j.colActionsGradient_327} />
                  <div className={j.colActions_326}>
                    <div className={dd["portal-container"]}>
                      <Button variant="text" size="tiny" iconLeft={<Icon.SquarePlus className="icon" />} />
                    </div>
                  </div>
                </div>
                <div className={j.topShader_316}>
                  <div />
                </div>

                {/* Pinned name column: checkbox + sample id. */}
                <div
                  className={classNames(j.leftContainer_315, rowsAnim?.className)}
                  {...rowsAnim?.attrs}
                  style={{
                    height: rows * ROW_H,
                    backgroundColor: "var(--bg-surface)",
                    backgroundImage: `linear-gradient(to right, transparent 0px, transparent ${COL_W - 1}px, ${LINE} ${COL_W - 1}px, ${LINE} ${COL_W}px, transparent ${COL_W}px), ${hLine}`,
                    backgroundSize: `100% ${ROW_H}px`,
                    backgroundPositionX: 32,
                    backgroundRepeat: "repeat-y",
                  }}
                >
                  {shown.map((s, r) => (
                    <div key={s.id} className={j.cellRow_314} style={{ position: "absolute", top: r * ROW_H, height: ROW_H }} {...rowAttrs(s.id)}>
                      <div className={classNames(j.checkboxCell_313, j.cell_311, j.container_459)} tabIndex={0} role="button" data-v={r === 0 ? "row-checkbox" : undefined}>
                        <div className={j.focusDisplayContainer_457}>
                          <Checkbox />
                        </div>
                      </div>
                      <CellShell style={{ position: "relative", width: COL_W }} v={r === 0 ? "cell-name" : undefined}>
                        <TextValue>{s.id}</TextValue>
                      </CellShell>
                    </div>
                  ))}
                </div>

                <div
                  className={classNames(j.content_310, rowsAnim?.className)}
                  {...rowsAnim?.attrs}
                  style={{ backgroundImage: allLines, backgroundSize: `100% ${ROW_H}px` }}
                >
                  {shown.map((s, r) =>
                    COLS.map((c, i) => (
                      <CellShell
                        key={`${s.id}-${c.key}`}
                        attrs={rowAttrs(s.id)}
                        style={{ position: "absolute", top: r * ROW_H, left: i * COL_W, width: COL_W, height: ROW_H }}
                        v={r === 0 && i === 0 ? "cell-text" : r === 0 && i === 3 ? "cell-file" : undefined}
                        highlighter={cellHighlighter?.({ row: r, key: c.key })}
                      >
                        {cellValue(s, c.key, r, fileCell)}
                      </CellShell>
                    )),
                  )}
                </div>

                {/* Add-row control under the pinned column. */}
                <div className={classNames(j.addCell_325, j.cellRow_314, j.leftContainer_315, rowsAnim?.className)} {...rowsAnim?.attrs}>
                  <div className={classNames(j.checkboxCell_313, j.cell_311)} />
                  <div className={classNames(j.bottomCell_312, j.cell_311)} style={{ width: COL_W }}>
                    <div>
                      <div className={classNames(j.container_149, j.center_151)}>
                        <Button variant="text" size="tiny" iconLeft={<Icon.SquarePlus />} />
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  className={rowsAnim?.className}
                  {...rowsAnim?.attrs}
                  style={{ gridArea: "bottom", backgroundImage: `linear-gradient(to right, transparent 0px, ${vLines(COLS.length + 1)})` }}
                />
                <div className={classNames(j.rightGridLines_328, rowsAnim?.className)} {...rowsAnim?.attrs} />
              </div>
            </div>
          </div>
        </div>

        {/* The collapsed right sidebar: just its info hinter at the top right. */}
        <div className={classNames(sb["collapse-container"], sb["collapsed"])} role="button" tabIndex={0} aria-expanded="false">
          <div className={sb["collapse-hover-container"]} />
          <div className={sb["container"]}>
            <div className={sb["collapse-hinter"]}>
              <Button variant="text" size="tiny" iconLeft={<Icon.Info className="icon" />} />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
