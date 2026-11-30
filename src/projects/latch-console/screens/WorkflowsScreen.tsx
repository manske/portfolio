"use client";

// Workflows: the launch parameters page for nf-core/rnaseq (console pages/WorkflowParams), with the
// run expanded and its samplesheet filled from the demo project. Markup follows the console's
// components (pageNavbar, schema table and flow sections, paramInput, samplesheet, SplitButton,
// sidebar) with their vendored CSS modules; legacy JSS styles are in workflows/legacy.module.css.
// Static: nothing here launches, imports or edits.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { SAMPLES, WORKFLOW, fastq } from "../demo";
import { AppShell } from "../shell/AppShell";
import { Button } from "../vendor/components/button";
import split from "../vendor/components/button/splitAction/index.module.css";
import dd from "../vendor/components/dropdown/index.module.css";
import fi from "../vendor/components/formInput/index.module.css";
import bean from "../vendor/components/jellybean/index.module.css";
import mdv from "../vendor/components/markdownViewer/index.module.css";
import nav from "../vendor/components/pageNavbar/index.module.css";
import sc from "../vendor/components/schema/index.module.css";
import side from "../vendor/components/sidebar/index.module.css";
import theme from "../vendor/css/theme.module.css";
import wp from "../vendor/pages/WorkflowParams/index.module.css";
import { ArrowInLibrary, ClearAll, SequenceFile } from "./workflows/icons";
import { EnumBean } from "./RegistryScreen";
import { PairedFiles } from "./workflows/RnaSeqSheet";
import { WorkflowSidebar } from "./workflows/WorkflowSidebar";
import lg from "./workflows/legacy.module.css";
import notes from "./workflows/notes.module.css";

const VERSION = `${WORKFLOW.version}`;
const RUN_NAME = "mouse_brain_regions";
const OUTPUT_DIR = "Bulk_RNAseq";
const SHEET_FIELDS = ["sample", "fastq_1", "fastq_2", "strandedness"] as const;
/** The filled sheet's columns: each sample's two FASTQs share one "files" cell (design change,
 *  Nathan 2026-11-27: kept from the redesigned sheet, the rest is the console's own). */
const FILLED_FIELDS = ["sample", "files", "strandedness"] as const;
/** Top-aligned cells in the filled sheet, so names line up with the first line of their files. */
const TOP: React.CSSProperties = { alignItems: "flex-start" };

/** States the Workflows animation (animations/WorkflowsAnimation) drives. Without it the page is
 *  the static replica: the sheet filled, the run valid, nothing open. With it, an unfilled sheet
 *  renders the console's empty samplesheet and its errors (paramInput/samplesheet "Required", the
 *  run row's warn flag, the launch bar's "Errors in row 1"), and `data-anim` hooks for the motion. */
export type WorkflowsAnimState = {
  /** The samplesheet has its rows. */
  filled: boolean;
  /** The empty sheet's Import Rows dropdown is open. */
  importOpen: boolean;
  /** The cursor rests on "From Registry". */
  registryHover: boolean;
  /** Launch is enabled (the console disables it only when there are no runs). */
  launchReady: boolean;
  /** The cursor rests on Launch. */
  launchHover: boolean;
  /** Launch has just become available (a one-off accent). */
  launchLit: boolean;
};

/** The console's info hint next to a param label (components/tooltip anchor + lucide Info). */
const InfoHint = ({ legacy = true }: { legacy?: boolean }) => (
  <div className={classNames(lg.tipContainer, lg.tipTop)}>
    <Icon.Info
      className={
        legacy
          ? classNames(lg.paramIcon, "icon", lg.hoverBlue)
          : classNames("icon", sc["icon"], sc["hover-blue"])
      }
    />
  </div>
);

/** paramInput row: label + hint over the value (legacy JSS layout). */
const ParamRow = ({
  label,
  children,
  v,
}: {
  label: string;
  children: React.ReactNode;
  v?: string;
}) => (
  <div className={lg.paramsRow}>
    <div className={lg.paramHeader}>
      <span className={lg.paramLabel} data-v={v}>
        {label}
      </span>
      <InfoHint />
    </div>
    <div className={lg.paramValue}>{children}</div>
  </div>
);

/** Enum select (closed): the console's styled control, md size. */
const Select = ({
  value,
  minWidth,
  v,
}: {
  value: string;
  minWidth: number;
  v?: string;
}) => (
  <div className={lg.selectWrapper}>
    <div className={lg.formContainer}>
      <div className={lg.formSubContainer}>
        <div
          tabIndex={0}
          role="button"
          className={classNames(lg.styledControl, lg.buttonContainer, lg.md)}
          style={{ minWidth }}
          data-v={v}
        >
          <div className={lg.buttonTitle}>{value}</div>
          <Icon.ChevronDown
            className={classNames(lg.chevron, "nopointer", "icon")}
          />
        </div>
      </div>
    </div>
  </div>
);

/** Fork toggle (button group of text buttons, the selected one pressed). */
const Fork = ({ options, v }: { options: string[]; v?: string }) => (
  <div className={sc["multi-select-container"]}>
    <div role="group" className={lg.buttonGroup} data-v={v}>
      {options.map((o, i) => (
        <Button
          key={o}
          variant="text"
          size="sm"
          pressed={i === 0}
          noMinWidth
          aria-pressed={i === 0}
        >
          {o}
        </Button>
      ))}
    </div>
  </div>
);

/** The empty sheet (paramInput/samplesheet with no rows): Add Row or Import Rows, and "Required"
 *  under it since the param is required. The Import Rows dropdown is the console's (From Registry,
 *  From Bulk Sequencing Data). */
const EmptySamplesheet = ({ anim }: { anim: WorkflowsAnimState }) => (
  <div className={lg.wrapper}>
    <div
      className={classNames(lg.samplesheetContainer, lg.emptySheet)}
      data-anim="sheet"
    >
      <div className={lg.emptySamplesheetContainer}>
        <div className={lg.buttonRow}>
          <Button variant="primary" iconLeft={<Icon.SquarePlus />}>
            Add Row
          </Button>
          <p className={lg.emptyOr}>or</p>
          <div className={lg.importAnchor}>
            <div className={dd["portal-container"]} data-anim="import-rows">
              <Button
                variant="secondary"
                iconLeft={<Icon.Import />}
                isDropdown
                pressed={anim.importOpen}
              >
                Import Rows
              </Button>
            </div>
            <div
              className={classNames(
                dd["container"],
                dd["visible"],
                lg.importDropdown,
              )}
              data-anim="import-dropdown"
              data-open={String(anim.importOpen)}
              style={{ opacity: anim.importOpen ? 1 : 0 }}
            >
              <div
                className={classNames(
                  dd["option-row"],
                  anim.registryHover && lg.rowHover,
                )}
                data-anim="from-registry"
              >
                <div className={dd["row-sub-container"]}>
                  <div className={dd["check-icon-placeholder"]} />
                  <div className={dd["icon-container"]}>
                    <ArrowInLibrary />
                  </div>
                  From Registry
                </div>
              </div>
              <div className={dd["option-row"]}>
                <div className={dd["row-sub-container"]}>
                  <div className={dd["check-icon-placeholder"]} />
                  <div className={dd["icon-container"]}>
                    <Icon.Import />
                  </div>
                  From Bulk Sequencing Data
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={lg.bottomRowControls} />
    </div>
    <div className={lg.errorDisplay} data-anim="required">
      <p>Required</p>
    </div>
  </div>
);

const Samplesheet = ({ anim }: { anim?: WorkflowsAnimState }) =>
  anim != null && !anim.filled ? (
    <EmptySamplesheet anim={anim} />
  ) : (
    <div className={lg.wrapper}>
      <div className={lg.samplesheetContainer} data-anim={anim && "sheet"}>
        <div
          className={lg.samplesheet}
          style={{
            gridTemplateColumns: "auto minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr) auto",
          }}
          data-anim={anim && "sheet-rows"}
        >
          <div className={lg.samplesheetHeaderItem} />
          {FILLED_FIELDS.map((f, i) => (
            <div
              key={f}
              className={lg.samplesheetHeaderItem}
              data-v={i === 0 ? "sheet-header" : undefined}
            >
              <span>{f}</span>
            </div>
          ))}
          <div className={lg.samplesheetHeaderItem} />
          {SAMPLES.map((s, r) => (
            <React.Fragment key={s.id}>
              <div className={lg.samplesheetItemButtonContainer} style={TOP}>
                <Button
                  variant="link"
                  size="tiny"
                  iconLeft={
                    <div className={lg.rotateIcon}>
                      <Icon.ChevronRight className="icon" />
                    </div>
                  }
                />
              </div>
              <div className={lg.samplesheetRowItem} style={TOP}>
                <span className={lg.samplesheetRowSpan}>{s.id}</span>
              </div>
              <div className={lg.samplesheetRowItem} style={TOP}>
                <PairedFiles sample={s.id} />
              </div>
              {/* Strandedness as the Registry's enum chip, so it matches where it came from. */}
              <div className={lg.samplesheetRowItem} style={TOP}>
                <EnumBean text="auto" />
              </div>
              <div className={lg.samplesheetItemButtonContainer} style={TOP}>
                <Button
                  variant="text"
                  size="tiny"
                  dangerOnHover
                  iconLeft={<Icon.X className="icon" />}
                />
              </div>
            </React.Fragment>
          ))}
        </div>
        <div
          className={classNames(lg.bottomRowControls, lg.empty)}
          data-anim={anim && "sheet-rows"}
        >
          <div className={lg.buttonRow}>
            <Button variant="link" size="tiny" iconLeft={<Icon.SquarePlus />}>
              Add Row
            </Button>
            <div className={dd["portal-container"]}>
              <Button
                variant="link"
                size="tiny"
                iconLeft={<Icon.Import />}
                isDropdown
              >
                Import Rows
              </Button>
            </div>
          </div>
          <div className={lg.pushDown} />
          <div className={lg.paginationToolbar}>
            <Button
              variant="link"
              size="tiny"
              disabled
              iconLeft={<Icon.ArrowLeft />}
            />
            <Button
              variant="link"
              size="tiny"
              disabled
              iconLeft={<Icon.ArrowRight />}
            />
            <div className={classNames(lg.pageNumberInput, lg.formContainer)}>
              <div className={lg.formSubContainer}>
                <div className={classNames(fi["input-container"], fi["sm"])}>
                  <input
                    className={classNames(
                      fi["input"],
                      fi["grey"],
                      fi["no-min-width"],
                    )}
                    step="any"
                    type="number"
                    value={1}
                    readOnly
                  />
                </div>
              </div>
            </div>
            <div className="pushdown" />
            <div className={dd["portal-container"]}>
              <div className={lg.buttonRow}>
                <p className={lg.detail}>of 1</p>
                <Button variant="link" size="tiny" isDropdown />
              </div>
            </div>
          </div>
          <div className={classNames(lg.rightSideBorder, lg.buttonRow)}>
            <Button variant="text" size="tiny" danger iconLeft={<ClearAll />} />
          </div>
        </div>
      </div>
    </div>
  );

const Section = ({
  title,
  children,
  v,
  anim,
}: {
  title: string;
  children: React.ReactNode;
  v?: string;
  anim?: string;
}) => (
  <div className={sc["flow-section"]} data-anim={anim}>
    <div
      className={classNames(sc["flow-section-title"], theme.fontH5)}
      data-v={v}
    >
      {title}
    </div>
    <div
      className={classNames(sc["flow-section-content"], sc["flow-container"])}
    >
      {children}
    </div>
  </div>
);

/** Directory param (paramInput/blob, isDir): path input, "Select Folder", and "View in Data Tab"
 *  once a folder is chosen. */
const DirInput = ({ value }: { value: string }) => (
  <div className={lg.blobWrapper}>
    <div className={lg.blobContainer}>
      <input
        readOnly
        type="text"
        className={lg.blobInput}
        value={value}
        placeholder="Select a directory…"
      />
      <Button variant="secondary" iconLeft={<Icon.Folder className="icon" />}>
        Select Folder
      </Button>
      <div className={classNames(lg.tipContainer, lg.tipCenter)}>
        <Button
          variant="text"
          iconLeft={<Icon.LogIn className="icon" />}
          ariaLabel="View in Data Tab"
        />
      </div>
    </div>
  </div>
);

/** The animation's hook on Launch (hover, lit); a layout-free wrapper, and none when static. */
const LaunchWrap = ({
  anim,
  children,
}: {
  anim?: WorkflowsAnimState;
  children: React.ReactNode;
}) =>
  anim == null ? (
    <>{children}</>
  ) : (
    <div
      className={lg.contents}
      data-anim="launch"
      data-hover={String(anim.launchHover)}
      data-lit={String(anim.launchLit)}
    >
      {children}
    </div>
  );

/** A param that forks into alternatives (Reference Genome, Alignment). */
const ForkSection = ({
  label,
  options,
  child,
  v,
}: {
  label?: string;
  options: string[];
  child: React.ReactNode;
  v?: string;
}) => (
  <div className={sc["flow-fork-container"]}>
    {label != null && (
      <div className={sc["param-header"]}>
        <span
          className={classNames(sc["param-label"], theme.fontFormTitle)}
          data-v="fork-label"
        >
          {label}{" "}
        </span>
        <InfoHint legacy={false} />
      </div>
    )}
    <Fork options={options} v={v} />
    <div className={sc["fork-children"]}>
      <div
        className={classNames(sc["flow-section-content"], sc["flow-container"])}
      >
        {child}
      </div>
    </div>
  </div>
);

export function WorkflowsScreen({
  anim,
  infoOpen = false,
}: {
  anim?: WorkflowsAnimState;
  /** Open the workflow's info sidebar (as the Data screen's is). Live keeps it collapsed. */
  infoOpen?: boolean;
} = {}) {
  const filled = anim?.filled ?? true;
  /** A `data-anim` hook, only when animated (the static page stays as it was). */
  const da = (name: string) => (anim != null ? name : undefined);
  // Idealized run-row preview (a design change from live, which dumps "sample: <id> (...)" per
  // record): what the sheet holds, the count first and the regions in muted text, on one line.
  const regions = [...new Set(SAMPLES.map((s) => s.region))].join(", ");
  const sheetPreview = (
    <span
      className={lg.sheetPreview}
      data-anim={da("sheet-preview")}
      data-shown={anim && String(filled)}
    >
      {SAMPLES.length} samples{" "}
      <span className={lg.sheetPreviewMuted}>· {regions}</span>
    </span>
  );
  return (
    <AppShell active="workflows">
      <div
        className={classNames(wp["container"], lg.root)}
        data-anim={da("page")}
      >
        <div className={wp["center-area"]}>
          <div className={wp["work-area"]}>
            {/* Page header: back link, title + version bean, version picker, tabs. */}
            <div className={nav["container"]} data-v="wf-header">
              <div className={nav["back-button-container"]}>
                <a
                  className={classNames(
                    "nolh",
                    nav["back-link"],
                    nav["element"],
                  )}
                  data-v="back-link"
                >
                  <Icon.ChevronLeft />
                  Back
                </a>
              </div>
              <div className={nav["topbar"]}>
                <div className={nav["title-container"]}>
                  <div
                    className={classNames(nav["title"], theme.fontH3)}
                    data-v="page-title"
                  >
                    {WORKFLOW.name}
                  </div>
                </div>
                {/* Design change (Nathan, 2026-11-27): no version badge beside the title; the
                    version picker on the right already shows it. */}
                <div className="pushdown" />
                <div className={nav["extra-nav-row"]}>
                  <div className={dd["portal-container"]}>
                    <Button variant="secondary" isDropdown>
                      {VERSION}
                    </Button>
                  </div>
                </div>
              </div>
              <div className={nav["links"]}>
                {["About", "Parameters", "Graph", "Executions"].map((t) => (
                  <a
                    key={t}
                    className={classNames(nav["element"], nav["tab-element"], {
                      [nav["selected"]]: t === "Parameters",
                    })}
                    style={{ position: "relative" }}
                    data-v={
                      t === "Parameters"
                        ? "tab-selected"
                        : t === "About"
                          ? "tab"
                          : undefined
                    }
                  >
                    <span className={nav["tab-label"]}>{t}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className={wp["select-bar"]}>
              <div className="pushdown" />
              <div className={dd["portal-container"]}>
                <Button
                  variant="secondary"
                  isDropdown
                  data-testid="workflow-params-use-test-data"
                  iconLeft={<SequenceFile className="icon" />}
                >
                  Use Test Data
                </Button>
              </div>
              <div
                className={classNames(
                  split["split-button-container"],
                  split["secondary"],
                )}
              >
                <Button
                  variant="secondary"
                  className={split["primary-button"]}
                  iconLeft={<Icon.FileInput className="icon" />}
                >
                  Import Bulk Data
                </Button>
                <div className={split["divider-tick"]} />
                <div className={dd["portal-container"]}>
                  <Button
                    variant="secondary"
                    className={split["secondary-actions-button"]}
                    isDropdown
                  />
                </div>
              </div>
            </div>

            <div className={wp["params-container"]}>
              <div>
                <div
                  className={sc["table"]}
                  style={{
                    gridTemplateColumns:
                      "min-content min-content repeat(3, 1fr) min-content min-content",
                  }}
                  data-v="runs-table"
                >
                  <div className={sc["header"]} />
                  <div className={classNames(sc["header"], sc["flag"])}>
                    <Icon.Flag className="icon" />
                  </div>
                  <div className={sc["header"]} data-v="table-header">
                    Samplesheet
                  </div>
                  <div className={sc["header"]}>Run Name</div>
                  <div className={sc["header"]}>Output Directory</div>
                  <div
                    className={classNames(sc["header"], sc["overflow-cell"])}
                  >
                    …
                  </div>
                  <div
                    className={classNames(
                      sc["icon-container-cell"],
                      sc["last-col"],
                      sc["header"],
                    )}
                  />

                  <div className={sc["icon-container-cell"]}>
                    <div
                      className={classNames(
                        sc["expand-icon-container"],
                        sc["active"],
                      )}
                      data-v="expand"
                    >
                      <Icon.ChevronUp />
                    </div>
                  </div>
                  <div className={sc["icon-container-cell"]}>
                    {anim == null ? (
                      <div
                        className={classNames(lg.tipContainer, lg.tipCenter)}
                      >
                        <Icon.Check
                          className={classNames("icon", sc["ok-icon"])}
                        />
                      </div>
                    ) : (
                      <div
                        className={classNames(
                          lg.tipContainer,
                          lg.tipCenter,
                          lg.flagStack,
                        )}
                      >
                        <Icon.AlertTriangle
                          className={classNames("icon", sc["warn-icon"])}
                          data-anim="flag"
                          data-shown={String(!filled)}
                        />
                        <Icon.Check
                          className={classNames("icon", sc["ok-icon"])}
                          data-anim="flag"
                          data-shown={String(filled)}
                        />
                      </div>
                    )}
                  </div>
                  <div className={sc["data-cell"]} data-v="data-cell">
                    &#8288;{sheetPreview}
                  </div>
                  <div className={sc["data-cell"]}>&#8288;{RUN_NAME}</div>
                  <div className={sc["data-cell"]}>&#8288;{OUTPUT_DIR}</div>
                  <div
                    className={classNames(sc["data-cell"], sc["overflow-cell"])}
                  >
                    …
                  </div>
                  <div
                    className={classNames(
                      sc["icon-container-cell"],
                      sc["last-col"],
                    )}
                  >
                    <div
                      className={classNames(
                        sc["remove-icon-container"],
                        sc["disabled"],
                      )}
                    />
                  </div>

                  <div className={sc["icon-container-cell"]} />
                  <div
                    className={classNames(
                      sc["params-container"],
                      sc["flow-container"],
                    )}
                    style={{ gridColumnStart: "span 5" }}
                  >
                    <Section
                      title="Samples"
                      v="section-title"
                      anim={da("samples-card")}
                    >
                      {/* Design change (Nathan, 2026-11-27): the section's notes sit at the top as
                          one formatted markdown block (live: two plain paragraphs under the sheet). */}
                      <div
                        className={classNames(
                          sc["md-text"],
                          mdv["container"],
                          mdv["scale-comfortable"],
                          notes.notes,
                        )}
                        data-v="samples-notes"
                      >
                        <p>
                          Add sample files and their read type is inferred from
                          their names, or import samples from the Registry.
                        </p>
                      </div>
                      <ParamRow label="Samplesheet" v="param-label">
                        <Samplesheet anim={anim} />
                      </ParamRow>
                    </Section>
                    <Section title="Reference Genome" anim={da("below")}>
                      <ForkSection
                        label="Reference Genome"
                        options={[
                          "Latch Verified Reference Genome",
                          "Custom Reference Genome",
                        ]}
                        v="fork-toggle"
                        child={
                          <ParamRow label="Latch Verified Reference Genome">
                            <Select
                              value="Mus musculus (GENCODE GRCm39)"
                              minWidth={323.953}
                              v="select"
                            />
                          </ParamRow>
                        }
                      />
                    </Section>
                    <Section title="Alignment" anim={da("below")}>
                      <ForkSection
                        options={["Traditional Alignment", "Pseudo Alignment"]}
                        child={
                          <ParamRow label="Alignment Algorithm">
                            <Select value="star_salmon" minWidth={131.703} />
                          </ParamRow>
                        }
                      />
                    </Section>
                    <Section title="Output Directory" anim={da("below")}>
                      <ParamRow label="Output Directory" v="output-label">
                        <DirInput value={`latch:///${OUTPUT_DIR}`} />
                      </ParamRow>
                    </Section>
                  </div>
                  <div
                    className={classNames(
                      sc["icon-container-cell"],
                      sc["last-col"],
                    )}
                  />
                </div>
                {/* Design change from live (Nathan, 2026-11-15): the console's add-button is meant to
                    span the table (schema .add-button { width: 100% }), but its tooltip wrapper is
                    fit-content, so live it renders as a small stub. Here it spans, as intended. */}
                <div
                  className={classNames(
                    lg.tipContainer,
                    lg.tipCenter,
                    lg.fullWidth,
                  )}
                  data-anim={da("below")}
                >
                  <Button
                    variant="secondary"
                    className={sc["add-button"]}
                    iconLeft={<Icon.Plus className="icon" />}
                  >
                    Add Row
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Launch bar. */}
          <div className={wp["submit-container"]} data-v="submit-bar">
            <div className={dd["portal-container"]}>
              <Button
                variant="secondary"
                iconLeft={<Icon.BellOff className="icon" />}
                data-testid="v-notify"
              >
                Off
              </Button>
            </div>
            {/* Design change (Nathan, 2026-11-27): the two run settings sit 8px apart, not the
                bar's 16px gap. */}
            <Button
              variant="secondary"
              iconLeft={<Icon.Cog />}
              ariaLabel="Open execution storage settings"
              title="Execution Storage"
              style={{ marginLeft: "calc(var(--margin-xs) - var(--margin-small))" }}
            />
            <div className="pushdown" />
            {/* The console's error summary beside Launch (pages/WorkflowParams: invalidSet). */}
            {anim != null && (
              <div
                className={classNames(wp["warning"], lg.launchWarning)}
                data-anim="launch-warning"
                data-shown={String(!filled)}
              >
                <Icon.AlertTriangle />
                Errors in row 1
              </div>
            )}
            {/* Design change from live (Nathan, 2026-11-15): one plain primary action, not the
                console's split button with a secondary-actions dropdown. */}
            <LaunchWrap anim={anim}>
              <Button
                id="launch-workflow"
                variant="primary"
                data-testid="v-launch"
                disabled={anim != null && !anim.launchReady}
              >
                <div className={wp["launch-workflow-container"]}>
                  <div className={wp["upload-spinner-container"]}>
                    <Icon.Loader className="icon" />
                  </div>
                  <div>
                    <span>Launch Workflow</span>{" "}
                    <Icon.ArrowRight className={wp["arrow-right"]} />
                  </div>
                </div>
              </Button>
            </LaunchWrap>
          </div>
        </div>

        {infoOpen ? (
          <WorkflowSidebar />
        ) : (
          /* The info sidebar, collapsed: only its hint button shows at the top right. */
          <div
            className={classNames(
              side["collapse-container"],
              side["collapsed"],
            )}
            role="button"
            tabIndex={0}
            aria-expanded="false"
          >
            <div className={side["collapse-hover-container"]} />
            <div className={side["container"]}>
              <div className={side["collapse-hinter"]}>
                <Button
                  variant="text"
                  size="tiny"
                  iconLeft={<Icon.Info className="icon" />}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
