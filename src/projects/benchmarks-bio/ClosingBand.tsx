"use client";

// The closing beat: the whole Overall page scrolling itself in the shared frame, with two phones
// overlapping its corner. Choreography: the frame fades (it's the container); the phones lead,
// rising in as one gesture, the second slightly after and travelling less.

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { SiteScroll } from "./SiteScroll";
import { EASE_OUT, FRAME_FADE } from "./motion";
import cls from "./showcase.module.css";

import Overall from "@/images/benchmarks-bio/phone-overall.webp";
import Security from "@/images/benchmarks-bio/phone-security.webp";

const PHONES = [
  { key: "overall", img: Overall, alt: "Overall leaderboard on a phone", rise: 48, delay: 0.15 },
  { key: "security", img: Security, alt: "Biosecurity theme on a phone", rise: 32, delay: 0.24 },
];

export function ClosingBand() {
  const reduce = useReducedMotion();
  return (
    <div className={cls.closing}>
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={FRAME_FADE}
      >
        <SiteScroll />
      </motion.div>
      <div className={cls.closingPhones}>
        {PHONES.map((p) => (
          <motion.div
            key={p.key}
            className={cls.closingPhone}
            initial={{ opacity: 0, y: reduce ? 0 : p.rise }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: reduce ? 0 : p.delay }}
          >
            <div className={cls.phone}>
              <img src={p.img.src} alt={p.alt} width={p.img.width} height={p.img.height} />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
