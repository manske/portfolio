import React from "react";
import { WorkCard, WorkCardWrapper } from "../workCard";

import ClippingMagicAppCard from "@/images/clipping-magic-app/clippingmagic-app-design-card.jpg";
import CodeDrawingCard from "@/images/code-drawings/code-drawing-card.jpg";
import DeltaCard from "@/images/delta/delta-card.jpg";
import LusitaniaCard from "@/images/lusitania-typeface/lusitania-card.jpg";
import RecompressorCard from "@/images/recompressor/recompressor-design-card.jpg";
import SpokGoMessagingCard from "@/images/spok-go-messaging/spok-go-messaging-preview.jpg";

export const WorkCardGrid = ({}: {}) => {
  return (
    <div className="container">
      <div className="row">
        <WorkCardWrapper>
          <WorkCard
            title="Spok Go: Activity Inbox"
            cardImg={SpokGoMessagingCard.src}
            subTitle="UI/UX, Product Design"
            link="/work/spok-go-messaging"
          />
        </WorkCardWrapper>
        <WorkCardWrapper>
          <WorkCard
            title="Recompressor"
            cardImg={RecompressorCard.src}
            subTitle="Design, UI, Development"
            link="/work/recompressor"
          />
        </WorkCardWrapper>
      </div>
      <div className="row">
        <WorkCardWrapper>
          <WorkCard
            title="Delta Air Lines"
            cardImg={DeltaCard.src}
            subTitle="Animation, Web Design, UI"
            link="/work/delta-air-lines"
          />
        </WorkCardWrapper>
        <WorkCardWrapper>
          <WorkCard
            title="Clipping Magic Webapp"
            cardImg={ClippingMagicAppCard.src}
            subTitle="Design, UX/UI, Development"
            link="/work/clipping-magic-app"
          />
        </WorkCardWrapper>
      </div>
      <div className="row">
        <WorkCardWrapper>
          <WorkCard
            title="Lusitania Typeface"
            cardImg={LusitaniaCard.src}
            subTitle="Typeface Development"
            link="/work/lusitania-typeface"
          />
        </WorkCardWrapper>

        <WorkCardWrapper>
          <WorkCard
            title="Code Drawings"
            cardImg={CodeDrawingCard.src}
            subTitle="Poster Series"
            link="/work/code-drawings"
          />
        </WorkCardWrapper>
      </div>
    </div>
  );
};
