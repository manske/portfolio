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

export const metadata: Metadata = {
  title: `Code Drawings — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="code__drawings">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Code Drawings </h1>
      </Hero>

      <Chunky>
        <div className="row">
          <div className="col-md-7 col-lg-5 offset-lg-1">
            <h3>Math is a beautiful thing. </h3>
            <hr className="tick" />
            <p>
              A small poster series that tries to bridge the gap between coding
              and design. Each poster image was drawn by the code below it using
              the Processing graphical library.{" "}
            </p>
          </div>
        </div>
        <img className="some__margin" src={Organic.src} alt="" />
      </Chunky>

      <div className="bg__xtra__darker container_bg">
        <Chunky>
          <img src={AllPosters.src} alt="" />
        </Chunky>
      </div>
    </MainTemplate>
  );
}
