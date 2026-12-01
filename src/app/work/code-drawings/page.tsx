import React from "react";
import { config } from "@/config/index.js";
import AllPosters from "@/images/code-drawings/code-drawings-all-posters.jpg";
import HeroImage from "@/images/code-drawings/code-drawings-hero-image.jpg";
import Organic from "@/images/code-drawings/code-drawings-organic-poster.jpg";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Img } from "@/components/img";

export const metadata: Metadata = {
  title: `Code Drawings — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="code__drawings">
      <Hero heroImg={HeroImage}>
        <p className="smalls">Project </p>
        <h1>Code Drawings </h1>
      </Hero>

      <Chunky>
        <div className="row">
          <div className="col-md-7 col-lg-5 offset-lg-1">
            <h3>Math is a beautiful thing. </h3>
            <hr className="tick" />
            <p>
              A small poster series that connects coding and design. The code
              printed below each poster drew its image, with the Processing
              graphics library.
            </p>
          </div>
        </div>
        <Img className="some__margin" src={Organic} alt="" />
      </Chunky>

      <div className="bg__xtra__darker container_bg">
        <Chunky>
          <Img src={AllPosters} alt="" />
        </Chunky>
      </div>
    </MainTemplate>
  );
}
