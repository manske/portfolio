"use client";

// Row "…" menus, after obsTree (obs options) and categoricalItem in the console.
import * as React from "react";

import { DropdownEdit, DropdownRow, DropdownSeparator, Select, TextInput } from "../product/components";
import * as I from "../product/icons";
import type { CategorySort, Range } from "./model";

type Step = "root" | "rename" | "filter" | "remap";

const FILTER_OPS = [
  { value: "gte", label: "≥ Greater or equal" },
  { value: "lte", label: "≤ Less or equal" },
  { value: "gt", label: "> Greater than" },
  { value: "lt", label: "< Less than" },
  { value: "eq", label: "= Equal" },
] as const;
type FilterOp = (typeof FILTER_OPS)[number]["value"];

function toRange(op: FilterOp, v: number): Range {
  const eps = Math.abs(v) * 1e-9 + 1e-12;
  switch (op) {
    case "gte":
      return { lo: v, hi: Infinity };
    case "gt":
      return { lo: v + eps, hi: Infinity };
    case "lte":
      return { lo: -Infinity, hi: v };
    case "lt":
      return { lo: -Infinity, hi: v - eps };
    default:
      return { lo: v, hi: v };
  }
}

function RenameStep({ initial, onBack, onSave }: { initial: string; onBack: () => void; onSave: (v: string) => void }) {
  const [value, setValue] = React.useState(initial);
  const ok = value.trim() !== "" && value.trim() !== initial;
  return (
    <DropdownEdit title="Rename" onBack={onBack}>
      <TextInput value={value} placeholder="New name…" onChange={setValue} onEnter={() => ok && onSave(value.trim())} autoFocus />
      <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny" disabled={!ok} onClick={() => onSave(value.trim())}>
        Save
      </button>
    </DropdownEdit>
  );
}

/** Menu for an obs column (categorical or continuous). */
export function ObsMenu({
  name,
  kind,
  close,
  sort,
  onSort,
  palette,
  onPalette,
  onFilter,
  onRename,
  onRemove,
  removeLabel = "Remove",
}: {
  name: string;
  kind: "categorical" | "continuous";
  close: () => void;
  sort?: CategorySort;
  onSort?: (s: CategorySort) => void;
  /** Current palette type. */
  palette: "categorical" | "continuous";
  onPalette: (p: "categorical" | "continuous") => void;
  onFilter?: (r: Range) => void;
  onRename?: (to: string) => void;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  const [step, setStep] = React.useState<Step>("root");
  const [op, setOp] = React.useState<FilterOp>("gte");
  const [value, setValue] = React.useState("");

  if (step === "rename" && onRename)
    return (
      <RenameStep
        initial={name}
        onBack={() => setStep("root")}
        onSave={(v) => {
          onRename(v);
          close();
        }}
      />
    );

  if (step === "filter" && onFilter) {
    const v = parseFloat(value);
    return (
      <DropdownEdit title="Specify filter" onBack={() => setStep("root")}>
        <Select options={FILTER_OPS.map((o) => ({ value: o.value, label: o.label }))} value={op} placeholder="Operation" onSelect={setOp} minMenuWidth={180} />
        <TextInput
          value={value}
          placeholder="Enter a number..."
          onChange={setValue}
          onEnter={() => {
            if (!Number.isFinite(v)) return;
            onFilter(toRange(op, v));
            close();
          }}
          autoFocus
        />
        <button
          className="lpFpfW_button lpFpfW_primary lpFpfW_tiny Hm7vBW_add-filter-button"
          disabled={!Number.isFinite(v)}
          onClick={() => {
            onFilter(toRange(op, v));
            close();
          }}
        >
          Add
        </button>
      </DropdownEdit>
    );
  }

  return (
    <>
      {kind === "continuous" && onFilter && (
        <DropdownRow icon={<I.Funnel />} onClick={() => setStep("filter")}>
          Filter
        </DropdownRow>
      )}
      {onRename && (
        <DropdownRow icon={<I.Edit3 />} onClick={() => setStep("rename")}>
          Rename
        </DropdownRow>
      )}
      {kind === "categorical" && onSort && (
        <>
          <DropdownSeparator>Sorting</DropdownSeparator>
          <DropdownRow icon={<I.ArrowDownAZ />} checked={sort === "alphabetically"} onClick={() => (onSort("alphabetically"), close())}>
            Alphabetically
          </DropdownRow>
          <DropdownRow icon={<I.SortDesc />} checked={sort === "cellCount"} onClick={() => (onSort("cellCount"), close())}>
            Cell Count
          </DropdownRow>
        </>
      )}
      <DropdownSeparator>Coloring Palette</DropdownSeparator>
      <DropdownRow icon={<I.Gradient />} checked={palette === "continuous"} onClick={() => (onPalette("continuous"), close())}>
        Continuous
      </DropdownRow>
      <DropdownRow icon={<I.SwatchBook />} checked={palette === "categorical"} onClick={() => (onPalette("categorical"), close())}>
        Categorical
      </DropdownRow>
      {onRemove && (
        <>
          <DropdownSeparator />
          <DropdownRow
            danger
            icon={<I.Trash2 />}
            onClick={() => {
              onRemove();
              close();
            }}
          >
            {removeLabel}
          </DropdownRow>
        </>
      )}
    </>
  );
}

/** Menu for one category value (categoricalItem). */
export function CategoryMenu({
  label,
  isNull,
  hidden,
  close,
  onToggle,
  onHideOthers,
  onRemap,
  onSetNull,
}: {
  label: string;
  isNull: boolean;
  hidden: boolean;
  close: () => void;
  onToggle: () => void;
  onHideOthers: () => void;
  onRemap: (to: string) => void;
  onSetNull: () => void;
}) {
  const [step, setStep] = React.useState<Step>("root");
  if (step === "remap")
    return (
      <DropdownEdit title="Remap" onBack={() => setStep("root")}>
        <RemapInput
          initial={label}
          onSave={(v) => {
            onRemap(v);
            close();
          }}
        />
      </DropdownEdit>
    );
  return (
    <>
      <DropdownRow
        icon={hidden ? <I.EyeClosed /> : <I.Eye />}
        onClick={() => {
          onToggle();
          close();
        }}
      >
        Toggle Visibility
      </DropdownRow>
      <DropdownRow
        icon={<I.EyesQuadrant />}
        onClick={() => {
          onHideOthers();
          close();
        }}
      >
        Hide Other Values
      </DropdownRow>
      <DropdownRow icon={<I.Edit3 />} onClick={() => setStep("remap")}>
        Remap
      </DropdownRow>
      {!isNull && (
        <>
          <DropdownSeparator />
          <DropdownRow
            danger
            icon={<I.CircleOff />}
            onClick={() => {
              onSetNull();
              close();
            }}
          >
            Set to Null
          </DropdownRow>
        </>
      )}
    </>
  );
}

function RemapInput({ initial, onSave }: { initial: string; onSave: (v: string) => void }) {
  const [value, setValue] = React.useState(initial);
  const ok = value.trim() !== "" && value.trim() !== initial;
  return (
    <>
      <TextInput value={value} placeholder="New value… (an existing value merges)" onChange={setValue} onEnter={() => ok && onSave(value.trim())} autoFocus />
      <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny" disabled={!ok} onClick={() => onSave(value.trim())}>
        Save
      </button>
    </>
  );
}

/** Menu for the background image row and the Images section. */
export function ImageMenu({
  visible,
  close,
  onToggle,
  onReset,
}: {
  visible: boolean;
  close: () => void;
  onToggle: () => void;
  onReset: () => void;
}) {
  return (
    <>
      <DropdownRow
        icon={visible ? <I.EyeClosed /> : <I.Eye />}
        onClick={() => {
          onToggle();
          close();
        }}
      >
        {visible ? "Hide image" : "Show image"}
      </DropdownRow>
      <DropdownRow
        icon={<I.RotateCcw />}
        onClick={() => {
          onReset();
          close();
        }}
      >
        Reset alignment
      </DropdownRow>
    </>
  );
}
