"use client";

// One browser window that wipes through the site's category themes: Overall (white),
// Applications (blue), Basic Research (lilac) and Biosecurity (black, IBM Plex Mono). Each
// theme holds, then the next is revealed left to right. Loops only while on screen; with
// reduced motion it holds on Overall.

import * as React from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { EASE_IN_OUT, FRAME_FADE } from "./motion";
import cls from "./showcase.module.css";

import Overall from "@/images/benchmarks-bio/theme-overall.webp";
import Applications from "@/images/benchmarks-bio/theme-applications.webp";
import Basic from "@/images/benchmarks-bio/theme-basic.webp";
import Security from "@/images/benchmarks-bio/theme-security.webp";

// Starts on Applications: the band above already shows the Overall page.
export const THEMES = [
  { key: "applications", url: "benchmarks.bio/oncology", img: Applications },
  { key: "basic", url: "benchmarks.bio/neuroscience", img: Basic },
  { key: "security", url: "benchmarks.bio/function", img: Security },
  { key: "overall", url: "benchmarks.bio", img: Overall },
];

const HOLD_MS = 2200;
const WIPE_S = 0.7;
// The wipe moves across the screen, so it uses the shared ease-in-out.
const EASE = EASE_IN_OUT;

export function ThemeReel({ className }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  // `index` is the theme on top (wiping in, or settled); the one under it stays painted until
  // the wipe finishes, so there is never a gap.
  const [index, setIndex] = React.useState(0);
  const [under, setUnder] = React.useState(0);

  React.useEffect(() => {
    if (!inView || reduce) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % THEMES.length), HOLD_MS + (index === under ? 0 : WIPE_S * 1000));
    return () => clearTimeout(id);
  }, [inView, reduce, index, under]);

  const top = THEMES[index];
  const base = THEMES[under];

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={FRAME_FADE}
    >
      <div className={`mockup-styler ${cls.reelScreen}`}>
        <div className={cls.reelViewport}>
        {/* Preload every theme so the first wipe of each doesn't flash. */}
        {THEMES.map((t) => (
          <link key={t.key} rel="preload" as="image" href={t.img.src} />
        ))}
        <img className={cls.reelImg} src={base.img.src} alt="" width={base.img.width} height={base.img.height} />
        {index !== under && (
          <motion.img
            key={top.key}
            className={cls.reelImg}
            src={top.img.src}
            alt=""
            width={top.img.width}
            height={top.img.height}
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: WIPE_S, ease: EASE }}
            onAnimationComplete={() => setUnder(index)}
          />
        )}
        {index !== under && (
          // A hairline riding the wipe's edge: a full-width layer translated across, so it moves
          // by transform (the hairline sits at the layer's left edge).
          <motion.span
            key={`edge-${top.key}`}
            className={cls.reelEdgeLayer}
            initial={{ x: "0%", opacity: 1 }}
            animate={{ x: "100%", opacity: [1, 1, 0] }}
            transition={{ duration: WIPE_S, ease: EASE }}
          >
            <i className={cls.reelEdge} />
          </motion.span>
        )}
        <span className={cls.srOnly}>
          The benchmarks.bio leaderboard in each category theme: Overall, Applications, Basic Research and Biosecurity.
        </span>
        </div>
      </div>
    </motion.div>
  );
}
