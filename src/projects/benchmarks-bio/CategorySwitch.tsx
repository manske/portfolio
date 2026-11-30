"use client";

// Band: switching benchmark categories. The site's mono category row (Overall | Omics, …) with a
// sliding 1px underline drives the leaderboard; each switch re-sorts the rows with the site's row
// motion. It advances on its own while in view; clicking a tab hands it over to the visitor.

import * as React from "react";
import { JetBrains_Mono } from "next/font/google";
import { useInView } from "framer-motion";

import { useScene } from "@/projects/h5ad-viewer/engine/timeline";
import { CATEGORIES } from "./categories";
import { Leaderboard } from "./Leaderboard";
import cls from "./categorySwitch.module.css";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"] });

/** Rows shown per category, so the band keeps one height while the ranking changes. */
const ROWS = 12;
const STEP_MS = 3400;

export function CategorySwitch({
  rows = ROWS,
  footnote,
  onChange,
}: {
  rows?: number;
  footnote?: string;
  /** The active category's key, whenever it changes (e.g. to update a frame's URL). */
  onChange?: (key: string) => void;
}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const tabsRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  const [manual, setManual] = React.useState(false);
  const [pointerIn, setPointerIn] = React.useState(false);
  const [bar, setBar] = React.useState({ x: 0, w: 0 });
  const shown = useInView(rootRef, { once: true, amount: 0.25 });

  // Underline follows the active tab.
  React.useLayoutEffect(() => {
    const measure = () => {
      const tab = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
      if (tab) setBar({ x: tab.offsetLeft, w: tab.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active]);

  useScene(
    rootRef,
    async (tl) => {
      await tl.wait(STEP_MS);
      setActive((i) => (i + 1) % CATEGORIES.length);
    },
    { ready: shown && !manual && !pointerIn },
  );

  const cat = CATEGORIES[active];
  React.useEffect(() => onChange?.(cat.key), [cat.key, onChange]);
  const data = React.useMemo(() => cat.rows.slice(0, rows), [cat, rows]);

  return (
    <div
      ref={rootRef}
      className={`${cls.root} ${mono.className}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPointerIn(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPointerIn(false)}
    >
      <div ref={tabsRef} role="tablist" aria-label="Benchmark category" className={cls.tabs}>
        {CATEGORIES.map((c, i) => (
          <React.Fragment key={c.key}>
            <button
              type="button"
              role="tab"
              data-tab={i}
              aria-selected={i === active}
              className={`${cls.tab} ${i === active ? cls.tabActive : ""}`}
              onClick={() => {
                setManual(true);
                setActive(i);
              }}
            >
              {c.label}
            </button>
            {i === 0 && (
              <span aria-hidden className={cls.divider}>
                |
              </span>
            )}
          </React.Fragment>
        ))}
        <span aria-hidden className={cls.underline} style={{ transform: `translateX(${bar.x}px)`, width: bar.w }} />
      </div>

      <div className={cls.benchmark} aria-live="polite">
        <span key={cat.key} className={cls.benchmarkName}>
          {cat.benchmark}
        </span>
      </div>

      <Leaderboard data={data} tour={false} legend={!!footnote} footnote={footnote} />
    </div>
  );
}
