"use client";

// The one frame every band uses: the same browser window, width, radius and shadow. It fades in
// as the band arrives (it's the container, so it doesn't travel); its content leads the motion.

import * as React from "react";
import { motion } from "framer-motion";

import { BrowserFrame } from "./BrowserFrame";
import { FRAME_FADE } from "./motion";
import cls from "./showcase.module.css";

export function Showcase({
  url = "benchmarks.bio",
  page = true,
  children,
  viewportClassName,
}: {
  url?: React.ReactNode;
  /** Pad the content like the site's page (px-8 pt-6); off for full-bleed content. */
  page?: boolean;
  children: React.ReactNode;
  viewportClassName?: string;
}) {
  return (
    <motion.div
      className={cls.showcase}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={FRAME_FADE}
    >
      <BrowserFrame url={url} viewportClassName={viewportClassName}>
        {page ? <div className={cls.page}>{children}</div> : children}
      </BrowserFrame>
    </motion.div>
  );
}
