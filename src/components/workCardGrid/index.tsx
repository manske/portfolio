import React from "react";
import { WorkCard, WorkCardWrapper } from "../workCard";

import CodeDrawingCard from "@/images/code-drawings/code-drawing-card.jpg";
import DeltaCard from "@/images/delta/delta-card.jpg";
// Exploded view of the real widget on ink navy: code, UI, tissue image, points; 2x (1760 × 2464).
import H5adViewerCard from "@/images/h5ad-viewer/h5ad-viewer-card.webp";
// Four console screens laid flat in offset rows and turned -30°, after the Spok card
// (capture-console/brick); 2x (1760 × 2464).
import LatchConsoleCard from "@/images/latch-console/latch-console-card.webp";
import LusitaniaCard from "@/images/lusitania-typeface/lusitania-card.jpg";
import RecompressorCard from "@/images/recompressor/recompressor-design-card.jpg";

// Newest first. Cards wrap two per row from md up, so the count can be odd.
const WORK = [
  {
    title: "LatchBio Console",
    cardImg: LatchConsoleCard.src,
    subTitle: "Product Design, Front End",
    link: "/work/latchbio-console",
  },
  {
    title: "LatchBio: h5ad Widget",
    cardImg: H5adViewerCard.src,
    subTitle: "Design Engineering, Data Viz",
    link: "/work/h5ad-viewer",
  },
  {
    title: "Recompressor",
    cardImg: RecompressorCard.src,
    subTitle: "Design, UI, Development",
    link: "/work/recompressor",
  },
  {
    title: "Delta Air Lines",
    cardImg: DeltaCard.src,
    subTitle: "Animation, Web Design, UI",
    link: "/work/delta-air-lines",
  },
  {
    title: "Lusitania Typeface",
    cardImg: LusitaniaCard.src,
    subTitle: "Typeface Development",
    link: "/work/lusitania-typeface",
  },
  {
    title: "Code Drawings",
    cardImg: CodeDrawingCard.src,
    subTitle: "Poster Series",
    link: "/work/code-drawings",
  },
];

export const WorkCardGrid = ({}: {}) => {
  return (
    <div className="container">
      <div className="row">
        {WORK.map((work) => (
          <WorkCardWrapper key={work.link}>
            <WorkCard {...work} />
          </WorkCardWrapper>
        ))}
      </div>
    </div>
  );
};
