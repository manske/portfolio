"use client";

import dynamic from "next/dynamic";
import * as React from "react";

import type { NotebookPart } from "./notebook/NotebookBridge";
import type { ViewerView } from "./viewer/ViewerReplica";

// Width the viewer is designed at (the console renders it at 880); its height is VIEWER_HEIGHT.
const VIEWER_WIDTH = 880;
// Same column as the viewer, so the cells line up with it and with the text above.
const NOTEBOOK_WIDTH = 880;

/**
 * The viewer and notebook are client-only (canvas/WebGL, scripted timelines), and the
 * viewer pulls in ~1.3MB of data on mount. Both are split into their own chunks and
 * mounted only when the reader scrolls near them.
 */
const ViewerReplica = dynamic(() => import("./viewer/ViewerReplica").then((m) => m.ViewerReplica), {
  ssr: false,
  loading: () => <Placeholder />,
});
const NotebookCell = dynamic(() => import("./notebook/NotebookBridge").then((m) => m.NotebookCell), {
  ssr: false,
});

/**
 * The viewer's height on the page: its design height (710px at 880 wide), but no taller than the
 * window less 64px of margin, so the whole widget fits on screen with room around it; and never
 * under 440px, where its lists and plot stop being usable (so the margin holds down to a
 * 504px window). FitToWidth's zoom scales every length inside it, the
 * window units too, so the window term is divided by it (--fit-zoom) to land at the real height.
 */
const VIEWER_HEIGHT =
  "min(var(--viewer-max-h, 710px), max(440px, calc((100dvh - 64px) / var(--fit-zoom, 1))))";
/** Where there's room, the widget grows past its 880px design width up to this, and its height
 *  cap with it (710px at 880, 800px at 1000), so the plot grows while staying about square. */
const VIEWER_MAX_WIDTH = 1000;
const viewerMaxHeight = (w: number) => Math.round(710 + Math.max(0, w - VIEWER_WIDTH) * 0.75);

function Placeholder() {
  return <div style={{ height: VIEWER_HEIGHT }} />;
}

/** True once the element comes within `margin` of the viewport (stays true). */
function useNearViewport(ref: React.RefObject<HTMLElement>, margin = "600px") {
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

/**
 * Lays the children out at their design width and, when the column is narrower
 * (phones, small tablets), scales them down with CSS zoom instead of letting the
 * console layout squash. The replica maps pointers with getBoundingClientRect and
 * clientX/Y, which both report zoomed coordinates, so lasso and pan stay aligned.
 */
function FitToWidth({
  width,
  maxWidth = width,
  children,
}: {
  width: number;
  /** Grow past `width` up to this where the column is wider (zoom stays 1). */
  maxWidth?: number;
  children: React.ReactNode | ((renderWidth: number) => React.ReactNode);
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [fit, setFit] = React.useState({ w: width, zoom: 1 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const avail = el.clientWidth;
      setFit(avail >= width ? { w: Math.min(maxWidth, Math.floor(avail)), zoom: 1 } : { w: width, zoom: avail / width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, maxWidth]);
  return (
    // Left-aligned, so the demo starts at the same edge as the case-study text.
    <div ref={ref} style={{ maxWidth }}>
      <div
        style={
          {
            width: fit.w,
            zoom: fit.zoom,
            "--fit-zoom": fit.zoom,
            "--viewer-max-h": `${viewerMaxHeight(fit.w)}px`,
          } as React.CSSProperties
        }
      >
        {typeof children === "function" ? children(fit.w) : children}
      </div>
    </div>
  );
}

/** Touch-first screens (phones, tablets): no hover and a coarse pointer. The widget is built
 *  for a mouse, so there it takes no input, and a pinch zooms the screen as on any image. A
 *  mouse or trackpad keeps the whole widget, however narrow the window. */
function useIsTouch() {
  const [touch, setTouch] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(hover: none) and (pointer: coarse)");
    const on = () => setTouch(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return touch;
}

/** One step of the story under the widget: a short title, its caption, and the view it sets. */
export interface ViewerStep {
  title: string;
  caption: React.ReactNode;
  view: Omit<ViewerView, "id">;
}

/**
 * The live widget, with its story under it: numbered captions, each of which sets the widget to
 * its view (what the cells are coloured by, which categories show). The first is the opening
 * view. The widget stays fully live between steps. On touch screens it's shown whole (scaled
 * down where needed) but takes no input: a pinch zooms the screen; the steps still set its view.
 */
export function LazyViewer({
  steps = [],
  note,
  touchNote = note,
}: {
  steps?: ViewerStep[];
  note?: React.ReactNode;
  /** The note on touch screens, where the widget takes no input. */
  touchNote?: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  const touch = useIsTouch();
  const [step, setStep] = React.useState(0);
  const view = steps[step] && { id: String(step), ...steps[step].view };
  return (
    // Wide screens (globals.css .viewer-layout): the steps sit beside the widget, which scales
    // down a little to share the row (FitToWidth). Narrower: the steps sit under it.
    <div ref={ref} className="viewer-layout">
      <div className="viewer-stage">
        <FitToWidth width={VIEWER_WIDTH} maxWidth={VIEWER_MAX_WIDTH}>
          {(w) =>
            near ? <ViewerReplica width={w} height={VIEWER_HEIGHT} view={view} inert={touch} /> : <Placeholder />
          }
        </FitToWidth>
        {/* Always right under the widget, in either layout. */}
        {(touch ? touchNote : note) && <p className="viewer-note">{touch ? touchNote : note}</p>}
      </div>
      {steps.length > 0 && (
        <div className="viewer-steps-col">
          <ol className="viewer-steps">
            {steps.map((st, i) => (
              <li key={st.title}>
                <button type="button" aria-pressed={i === step} onClick={() => setStep(i)}>
                  <span className="viewer-steps__n">{i + 1}</span>
                  <span className="viewer-steps__body">
                    <span className="viewer-steps__title">{st.title}</span>
                    <span className="viewer-steps__caption">{st.caption}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// Each cell's finished height at its 880px design width (measured), reserved until it
// mounts so nothing below jumps. Once mounted, each cell holds this height itself.
const CELL_HEIGHT: Record<NotebookPart, number> = { viewer: 1047, counts: 308, lasso: 188, markers: 229 };

/** One notebook cell, so the page can put its own text between cells. */
export function LazyNotebookCell({ part }: { part: NotebookPart }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  return (
    <div ref={ref}>
      <FitToWidth width={NOTEBOOK_WIDTH}>
        {near ? <NotebookCell part={part} /> : <div style={{ height: CELL_HEIGHT[part] }} />}
      </FitToWidth>
    </div>
  );
}
