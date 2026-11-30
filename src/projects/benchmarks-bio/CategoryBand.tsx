"use client";

// Category switching in the shared frame. The frame's URL follows the active tab to the route the
// site opens for it, so the switch reads as moving around the real site.

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";

import { CategorySwitch } from "./CategorySwitch";
import { Showcase } from "./Showcase";
import { EASE_OUT } from "./motion";

const PATH: Record<string, string> = {
  overall: "",
  omics: "/metagenomics",
  therapeutics: "/txbench-oligo",
  biosecurity: "/function",
  applications: "/oncology",
  "basic-research": "/neuroscience",
};

export function CategoryBand() {
  const [key, setKey] = React.useState("overall");
  const url = `benchmarks.bio${PATH[key] ?? ""}`;
  return (
    <Showcase
      url={
        // Crossfade (popLayout), not wait: the old URL leaves while the new one arrives.
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={url}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {url}
          </motion.span>
        </AnimatePresence>
      }
    >
      <CategorySwitch onChange={setKey} />
    </Showcase>
  );
}
