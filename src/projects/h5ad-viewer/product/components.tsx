"use client";

// Console components re-implemented on the console's own markup and classes
// (see console.css). Behavior is kept to what the replica needs.
import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import * as I from "./icons";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ------------------------------------------------------------------ Select ---

export interface SelectOption<T> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  /** Draws a separator under this row (e.g. under "New observation..."). */
  divider?: boolean;
}

/** components/select (react-jss classes harvested from the console). */
export function Select<T>({
  options,
  value,
  placeholder,
  onSelect,
  open: openProp,
  onOpenChange,
  hover,
  rowRef,
  controlRef,
  minMenuWidth = 220,
  values,
  onValuesChange,
}: {
  options: SelectOption<T>[];
  value: T | null;
  /** Multiple mode (components/multipleSelect): rows toggle and the menu stays open. */
  values?: T[];
  onValuesChange?: (values: T[]) => void;
  placeholder: string;
  onSelect?: (value: T) => void;
  /** Controlled open state (for scripted playback); uncontrolled otherwise. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Scripted hover on a row (by label). */
  hover?: string | null;
  rowRef?: (label: string) => (el: HTMLElement | null) => void;
  controlRef?: (el: HTMLElement | null) => void;
  minMenuWidth?: number;
}) {
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? openState;
  const setOpen = (v: boolean) => {
    setOpenState(v);
    onOpenChange?.(v);
  };
  const rootRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const controlEl = React.useRef<HTMLElement | null>(null);
  const [rect, setRect] = React.useState<DOMRect | null>(null);

  React.useEffect(() => {
    if (!open || openProp != null) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !menuRef.current?.contains(t)) setOpenState(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, openProp]);

  // Like the console, the menu renders in a fixed-position portal so panels
  // with overflow clipping can't cut it off.
  React.useLayoutEffect(() => {
    if (!open) return;
    // Follow the control every frame, so the menu stays attached if the
    // panel it lives in is dragged, scrolled or resized.
    let raf = 0;
    let last = "";
    const update = () => {
      const r = controlEl.current?.getBoundingClientRect() ?? null;
      const key = r ? `${r.left},${r.bottom},${r.width}` : "";
      if (key !== last) {
        last = key;
        setRect(r);
      }
      raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const multi = values != null;
  const selected = multi ? undefined : options.find((o) => o.value === value);
  const isChecked = (v: T) => (multi ? values!.includes(v) : v === value);

  return (
    <div className="h5mj-container-202" ref={rootRef}>
      <div className="h5mj-subContainer-204" style={{ position: "relative" }}>
        <div
          ref={(el) => {
            controlEl.current = el;
            controlRef?.(el);
          }}
          role="button"
          tabIndex={0}
          className={cx("h5mj-styledControl-170 h5mj-buttonContainer-172 h5mj-sm-190", open && "h5mj-active-187")}
          onClick={() => setOpen(!open)}
        >
          <div className="h5mj-buttonTitle-183">
            {multi && values!.length > 0 ? (
              <span className="h5m-ellipsis" title={values!.join(", ")}>
                {options.filter((o) => values!.includes(o.value)).map((o) => o.label).join(", ")}
              </span>
            ) : selected ? (
              <>
                {selected.icon && <div className="h5mj-iconContainer-177">{selected.icon}</div>}
                {selected.label}
              </>
            ) : (
              <span className="h5mj-placeholder-175">{placeholder}</span>
            )}
          </div>
          <I.ChevronDown className={cx("h5mj-chevron-184 nopointer icon", open && "h5mj-active-187")} />
        </div>
        {typeof document !== "undefined" &&
          createPortal(
            <div className="h5m-product h5m-portal">
              <AnimatePresence>
              {open && rect && (
                <motion.div
                  key="menu"
                  ref={menuRef}
                  className="h5mj-pickerContentContainer-176"
                  style={{
                    position: "fixed",
                    top: rect.bottom + 4,
                    left: rect.left,
                    minWidth: Math.max(minMenuWidth, rect.width),
                    maxHeight: 320,
                  }}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.12 }}
                >
                  {options.map((o) => (
                    <div
                      key={o.label}
                      ref={rowRef?.(o.label)}
                      className={cx("h5mj-pickerRow-178", hover === o.label && "is-hover", o.divider && "h5m-picker-divider")}
                      onClick={() => {
                        if (multi) {
                          onValuesChange?.(isChecked(o.value) ? values!.filter((v) => v !== o.value) : [...values!, o.value]);
                          return;
                        }
                        onSelect?.(o.value);
                        setOpen(false);
                      }}
                    >
                      <div className="h5mj-rowSubContainer-181">
                        <div className="h5mj-checkIconPlacehodler-182">{isChecked(o.value) && <I.Check />}</div>
                        {o.icon && <div className="h5mj-iconContainer-177">{o.icon}</div>}
                        {o.label}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
              </AnimatePresence>
            </div>,
            document.body,
          )}
      </div>
    </div>
  );
}

/** components/formInput (sm, grey). */
export function TextInput({
  value,
  placeholder,
  onChange,
  onEnter,
  focus,
  inputRef,
  autoFocus,
}: {
  value: string;
  placeholder: string;
  onChange?: (v: string) => void;
  onEnter?: () => void;
  /** Scripted focus ring. */
  focus?: boolean;
  inputRef?: (el: HTMLElement | null) => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="h5mj-container-202 h5mj-sm-207">
      <div className="h5mj-subContainer-204">
        <div ref={inputRef} className="RUvsbq_input-container RUvsbq_sm">
          <input
            className={cx("RUvsbq_input RUvsbq_grey", focus && "is-focus")}
            placeholder={placeholder}
            value={value}
            readOnly={onChange == null}
            tabIndex={onChange == null ? -1 : 0}
            autoFocus={autoFocus}
            onChange={(e) => onChange?.(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- sidebar ---

export function Section({
  icon,
  title,
  open = true,
  onToggle,
  actions,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  open?: boolean;
  onToggle?: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="f0JaOG_section">
      <div className="f0JaOG_section-header">
        <button className={cx("f0JaOG_section-header-toggle", !open && "f0JaOG_collapsed")} onClick={onToggle}>
          <I.ChevronRight />
        </button>
        <div className="f0JaOG_section-header-title Fn2NZa_fontDetail" onClick={onToggle}>
          {icon}
          {title}
        </div>
        <div className="pushdown" />
        {actions !== undefined ? actions : (
          <div className="_0xt7Xa_portal-container">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square" onClick={(e) => e.stopPropagation()}>
              <I.Plus />
            </button>
          </div>
        )}
      </div>
      {open && <div className="f0JaOG_section-content">{children}</div>}
    </div>
  );
}

export function TreeItem({
  name,
  title,
  expanded,
  expandable = true,
  colorBy,
  filtered,
  onClearFilter,
  selecting,
  onToggle,
  onColorBy,
  onAddCells,
  addCellsRef,
  menu,
  children,
}: {
  /** Contents of the row's "…" menu. */
  menu?: (close: () => void) => React.ReactNode;
  name: string;
  title?: string;
  expanded?: boolean;
  expandable?: boolean;
  colorBy?: boolean;
  /** Some of this observation's values are hidden by a filter. */
  filtered?: boolean;
  onClearFilter?: () => void;
  /** A lasso selection exists: offer "Add selected cells to new observation". */
  selecting?: boolean;
  onToggle?: () => void;
  onColorBy?: () => void;
  onAddCells?: () => void;
  addCellsRef?: (el: HTMLElement | null) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="lpG4HW_h5-tree-item Hm7vBW_show-on-hover-container">
      <div className="lpG4HW_header">
        <div className="lpG4HW_header-left Fn2NZa_fontBodySm">
          {expandable && (
            <button className={cx("lpG4HW_h5-tree-item-toggle", !expanded && "lpG4HW_collapsed")} onClick={onToggle}>
              <I.ChevronRight />
            </button>
          )}
          <div className="lpG4HW_header-title lpG4HW_clickable" title={title} onClick={onToggle}>
            {name}
          </div>
          {filtered && (
            <div className="h5mj-container-88 h5mj-center-90" data-tip="Show all cells">
              <button
                className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square lpG4HW_tiny-button-square"
                onClick={onClearFilter}
              >
                <I.ScanEye />
              </button>
            </div>
          )}
        </div>
        <div className="lpG4HW_header-actions">
          <RowMenu menu={menu} wrapperClass="Hm7vBW_show-on-hover" />
          <div className="h5mj-container-88 h5mj-center-90" title={colorBy ? "Colored by" : "Color by"}>
            <button
              className={cx(
                "lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_color-by-button",
                colorBy && "Hm7vBW_active",
              )}
              onClick={onColorBy}
            >
              {colorBy ? <I.PaintBucketDuoTone /> : <I.PaintBucket />}
            </button>
          </div>
          {selecting && (
            <div className="h5mj-container-88 h5mj-center-90" title="Add selected cells to new observation">
              <div className="_0xt7Xa_portal-container">
                <button ref={addCellsRef} className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square" onClick={onAddCells}>
                  <I.AddCells />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {expanded && children && <div className="lpG4HW_body">{children}</div>}
    </div>
  );
}

export function CategoricalItem({
  label,
  count,
  color,
  hidden,
  selecting,
  onToggleHidden,
  onOnly,
  onAddCells,
  rowRef,
  menu,
  entering,
}: {
  menu?: (close: () => void) => React.ReactNode;
  /** Just added (e.g. a new category from Annotate): the row animates in (h5m-row-enter). */
  entering?: boolean;
  label: string;
  count: React.ReactNode;
  /** Shown while the observation is the color-by key; null renders the neutral (hidden) swatch. */
  color?: string | null;
  hidden?: boolean;
  selecting?: boolean;
  onToggleHidden?: () => void;
  onOnly?: () => void;
  onAddCells?: () => void;
  rowRef?: (el: HTMLElement | null) => void;
}) {
  return (
    <div
      ref={rowRef}
      className={cx("TlDZza_container Fn2NZa_fontDetail", hidden && "TlDZza_hidden", entering && "h5m-row-enter")}
    >
      <div className="TlDZza_categorical-item-left">
        <div
          className="TlDZza_eye-button-container TlDZza_hover-show-button-container"
          data-tip={hidden ? "Show cells" : "Hide cells"}
        >
          <button
            className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square TlDZza_tiny-button-square"
            onClick={onToggleHidden}
          >
            {hidden ? <I.EyeClosed /> : <I.Eye />}
          </button>
        </div>
        {/* Design change (Nathan, 2026-11-29): a hidden row's name is a click target too, so
            showing it again doesn't need the small eye (live, only the eye toggles it). */}
        <div
          className={cx("TlDZza_categorical-item-value", hidden && onToggleHidden && "h5m-hidden-label")}
          onClick={hidden ? onToggleHidden : undefined}
        >
          {label}
        </div>
      </div>
      <div className="TlDZza_categorical-item-right">
        {/* Design change (Nathan, 2026-11-27): "Only" sits with the row menu in a fixed spot on
            the right (live, it follows the name), and the pair floats over the name's end on
            hover instead of holding space (h5-row-actions, ViewerReplica.module.css). */}
        <div className="h5-row-actions">
          <div className="TlDZza_hover-show-button-container" data-tip="Show only these cells">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny TlDZza_tiny-button-padding" onClick={onOnly}>
              Only
            </button>
          </div>
          <RowMenu menu={menu} wrapperClass="TlDZza_hover-show-button-container" buttonClass="TlDZza_tiny-button-square" />
        </div>
        <div className="TlDZza_categorical-item-count">{count}</div>
        {color !== undefined && (
          <div className="TlDZza_color-dot" style={color ? { backgroundColor: color } : undefined} />
        )}
        {selecting && (
          <div className="h5mj-container-88 h5mj-center-90">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square TlDZza_tiny-button-square" onClick={onAddCells}>
              <I.AddCells />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Dropdown ---

/**
 * components/dropdown: a trigger plus a portaled menu anchored under it.
 * `children` receives `close` so rows can dismiss the menu.
 */
export function DropdownMenu({
  trigger,
  children,
  align = "right",
  minWidth = 200,
}: {
  trigger: (props: { open: boolean; toggle: (e: React.MouseEvent) => void; ref: (el: HTMLElement | null) => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "left" | "right";
  minWidth?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const anchor = React.useRef<HTMLElement | null>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const close = React.useCallback(() => setOpen(false), []);

  React.useLayoutEffect(() => {
    if (!open) return;
    let raf = 0;
    let last = "";
    const track = () => {
      const r = anchor.current?.getBoundingClientRect() ?? null;
      const key = r ? `${r.left},${r.bottom}` : "";
      if (key !== last) {
        last = key;
        setRect(r);
      }
      raf = requestAnimationFrame(track);
    };
    track();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      // Select menus opened from inside this dropdown are portaled; clicks there stay "inside".
      if ((t as Element).closest?.(".h5mj-pickerContentContainer-176")) return;
      if (!menu.current?.contains(t) && !anchor.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Keep the menu on screen.
  const left = rect ? (align === "right" ? rect.right - minWidth : rect.left) : 0;
  const style: React.CSSProperties = rect
    ? {
        position: "fixed",
        top: Math.min(rect.bottom + 4, window.innerHeight - 40),
        left: Math.max(8, Math.min(left, window.innerWidth - minWidth - 8)),
        minWidth,
        maxHeight: Math.max(160, window.innerHeight - rect.bottom - 16),
        zIndex: 1000,
      }
    : {};

  return (
    <>
      {trigger({
        open,
        toggle: (e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        },
        ref: (el) => (anchor.current = el),
      })}
      {open &&
        rect &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="h5m-product h5m-portal">
            <div ref={menu} className="_0xt7Xa_container _0xt7Xa_visible" style={style} onClick={(e) => e.stopPropagation()}>
              {children(close)}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function DropdownRow({
  icon,
  checked,
  danger,
  disabled,
  onClick,
  children,
}: {
  icon?: React.ReactNode;
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cx("_0xt7Xa_option-row", danger && "_0xt7Xa_danger", disabled && "_0xt7Xa_disabled", (disabled || !onClick) && "_0xt7Xa_non-interactive")}
      onClick={disabled ? undefined : onClick}
    >
      <div className="_0xt7Xa_row-sub-container">
        <div className="_0xt7Xa_check-icon-placeholder">{checked && <I.Check />}</div>
        {icon && <div className="_0xt7Xa_icon-container">{icon}</div>}
        {children}
      </div>
    </div>
  );
}

export function DropdownSeparator({ children }: { children?: React.ReactNode }) {
  return <div className="_0xt7Xa_separator">{children != null && <div className="_0xt7Xa_separator-title">{children}</div>}</div>;
}

/** The "‹ Title" header + body used by the menus' Rename / Filter / Remap steps. */
export function DropdownEdit({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <>
      <div className="Hm7vBW_dropdown-edit-container">
        <div className="Hm7vBW_dropdown-header">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square" onClick={onBack}>
            <I.ChevronLeft />
          </button>
          {title}
        </div>
      </div>
      <DropdownSeparator />
      <div className="Hm7vBW_dropdown-edit-container">{children}</div>
    </>
  );
}

/** The ellipsis trigger the console uses for row menus. */
export function EllipsisTrigger({
  open,
  toggle,
  refCb,
  className,
}: {
  open: boolean;
  toggle: (e: React.MouseEvent) => void;
  refCb: (el: HTMLElement | null) => void;
  className?: string;
}) {
  return (
    <div className="_0xt7Xa_portal-container">
      <button
        ref={refCb}
        className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed", className)}
        onClick={toggle}
      >
        <I.Ellipsis />
      </button>
    </div>
  );
}

/** A hover-revealed "…" that opens `menu`; stays visible while the menu is open. */
function RowMenu({
  menu,
  wrapperClass,
  buttonClass,
}: {
  menu?: (close: () => void) => React.ReactNode;
  wrapperClass: string;
  buttonClass?: string;
}) {
  if (!menu)
    return (
      <div className={wrapperClass}>
        <div className="_0xt7Xa_portal-container">
          <button className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", buttonClass)}>
            <I.Ellipsis />
          </button>
        </div>
      </div>
    );
  return (
    <DropdownMenu
      trigger={({ open, toggle, ref }) => (
        <div className={cx(wrapperClass, open && "Hm7vBW_force-show")}>
          <EllipsisTrigger open={open} toggle={toggle} refCb={ref} className={buttonClass} />
        </div>
      )}
    >
      {menu}
    </DropdownMenu>
  );
}

/**
 * Console Tooltip (components/tooltip, "sm"): inverse surface, detail type, arrow.
 * Mounted once per viewer; any descendant with `data-tip` gets one on hover/focus.
 */
export function Tooltips({ rootRef }: { rootRef: React.RefObject<HTMLElement | null> }) {
  const [tip, setTip] = React.useState<{
    text: string;
    keys?: string;
    x: number;
    y: number;
    below: boolean;
    /** Shown while warm: skip the fade and slide from the previous button. */
    instant: boolean;
  } | null>(null);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // Warm-up / cool-down (like Radix skipDelayDuration): the first tooltip waits
    // OPEN_DELAY; while one is showing, or for COOL_DOWN after it hides, the next
    // one appears immediately. A short GRACE bridges the gaps between buttons.
    const OPEN_DELAY = 500;
    const COOL_DOWN = 400;
    const GRACE = 90;
    let openTimer = 0;
    let hideTimer = 0;
    let coolTimer = 0;
    let warm = false;
    let visible = false;
    let current: HTMLElement | null = null;
    const show = (el: HTMLElement, instant: boolean) => {
      const text = el.dataset.tip;
      if (!text) return;
      const r = el.getBoundingClientRect();
      const below = r.bottom + 40 < window.innerHeight;
      visible = warm = true;
      window.clearTimeout(coolTimer);
      setTip({ text, keys: el.dataset.tipKeys, x: r.left + r.width / 2, y: below ? r.bottom + 6 : r.top - 6, below, instant });
    };
    const hideNow = (cool = true) => {
      window.clearTimeout(openTimer);
      window.clearTimeout(hideTimer);
      if (visible && cool) {
        window.clearTimeout(coolTimer);
        coolTimer = window.setTimeout(() => (warm = false), COOL_DOWN);
      }
      if (!cool) warm = false;
      visible = false;
      setTip(null);
    };
    const over = (e: Event) => {
      const el = (e.target as Element).closest<HTMLElement>("[data-tip]");
      if (el === current) return;
      current = el;
      window.clearTimeout(openTimer);
      if (el && root.contains(el)) {
        window.clearTimeout(hideTimer);
        if (warm) show(el, true);
        else openTimer = window.setTimeout(() => show(el, false), OPEN_DELAY);
      } else if (visible) {
        hideTimer = window.setTimeout(() => hideNow(), GRACE);
      }
    };
    const leave = () => {
      current = null;
      hideNow();
    };
    // Clicking a button dismisses its tooltip and resets the warm-up.
    const down = () => {
      current = null;
      hideNow(false);
    };
    root.addEventListener("pointerover", over);
    root.addEventListener("focusin", over);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerdown", down);
    root.addEventListener("focusout", leave);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(coolTimer);
      root.removeEventListener("pointerover", over);
      root.removeEventListener("focusin", over);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("focusout", leave);
    };
  }, [rootRef]);
  // Keep the tooltip inside the window: centered on its button, then nudged in from an edge it
  // would cross (8px margin). The arrow stays on the button (--tip-shift moves it back).
  const tipRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    el.style.marginLeft = "0px";
    el.style.setProperty("--tip-shift", "0px");
    // From the target position, not the live box: a warm tooltip slides between buttons (left
    // transitions), so mid-slide its box is still at the previous one.
    const half = el.offsetWidth / 2;
    const left = (tip?.x ?? 0) - half;
    const right = (tip?.x ?? 0) + half;
    const EDGE = 8;
    const shift = right > window.innerWidth - EDGE ? window.innerWidth - EDGE - right : left < EDGE ? EDGE - left : 0;
    el.style.marginLeft = `${shift}px`;
    el.style.setProperty("--tip-shift", `${shift}px`);
  }, [tip]);
  if (!tip || typeof document === "undefined") return null;
  return createPortal(
    <div className="h5m-product h5m-portal">
      <div
        ref={tipRef}
        className={cx("h5m-tooltip", tip.below ? "is-below" : "is-above", tip.instant && "is-instant")}
        style={{ left: tip.x, top: tip.y }}
        role="tooltip"
      >
        <div className="h5m-tooltip-body Fn2NZa_fontDetail">
          {tip.text}
          {tip.keys && (
            <span className="h5m-kbd-group">
              {tip.keys.split(" ").map((k) => (
                <kbd key={k} className="h5m-kbd">
                  {k}
                </kbd>
              ))}
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
