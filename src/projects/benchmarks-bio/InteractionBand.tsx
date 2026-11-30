"use client";

// The chart's interaction details at real size: the top of the leaderboard on a plain sheet. A
// cursor rests on a row (the others dim, the card opens with its confidence interval), then moves
// to an LSVP row, where the card eases to its larger size to carry the caveat. The visitor's own
// pointer takes over as soon as it enters.

import * as React from "react";
import { motion } from "framer-motion";

import { Leaderboard, type TourStop } from "./Leaderboard";
import { OVERALL } from "./data";
import { FRAME_FADE } from "./motion";
import cls from "./showcase.module.css";

const ROWS = OVERALL.slice(0, 8);
// Down three neighbouring rows, so the card glides a short way each time; the middle one is LSVP,
// where the card grows to carry the caveat.
const TOUR: TourStop[] = [
  { id: "sonnet-5-5-pi", ms: 1700 },
  { id: "fable-5-1-lsvp-pi", ms: 3400 },
  { id: "gemini-4-argon-pi", ms: 1700 },
];

export function InteractionBand() {
  return (
    <motion.div
      className={cls.plate}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={FRAME_FADE}
    >
      <div className={cls.plateCard}>
        <Leaderboard data={ROWS} tour={TOUR} axis={false} legend={false} tipsBelow tourDelay={1200} />
      </div>
    </motion.div>
  );
}
