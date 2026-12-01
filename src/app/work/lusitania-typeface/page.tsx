import React from "react";
import { config } from "@/config/index.js";
import CloseUpPoster from "@/images/lusitania-typeface/close-up-poster.jpg";
import Glyphs from "@/images/lusitania-typeface/glyphs.svg";
import HOD from "@/images/lusitania-typeface/hod.svg";
import InTheLand from "@/images/lusitania-typeface/in-the-land.svg";
import HeroImage from "@/images/lusitania-typeface/lusitania-hero.jpg";
import TwoPosters from "@/images/lusitania-typeface/posters-b&w.jpg";
import Sketches from "@/images/lusitania-typeface/sketches.jpg";
import WhenIStand from "@/images/lusitania-typeface/when-i-meet.svg";

import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Img } from "@/components/img";

export const metadata: Metadata = {
  title: `Lusitania Typeface — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="lusitania__typeface">
      <Hero heroImg={HeroImage}>
        <p className="smalls">Project </p>
        <h1>Lusitania Typeface</h1>
      </Hero>

      <Chunky>
        <div className="row">
          <div className="col col-md-7 offset-md-1">
            <h3>A modern serif typeface</h3>
            <hr className="tick" />
            <p>
              This typeface is my attempt at type design. It takes its name from the{" "}
              <Link href="https://en.wikipedia.org/wiki/RMS_Lusitania" target="_blank" inline>
                Lusitania
              </Link>
              , a British passenger ship that a German U-boat sank during World War I.
              Historians say that the sinking was a major reason that the U.S. joined
              the war on the side of the Allies.
            </p>
          </div>
        </div>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-10 offset-md-1">
            <Img src={Glyphs} alt="The Lusitania capitals, figures and punctuation" />
          </div>
        </div>
        <div className="small-spacer"></div>
      </Chunky>

      <div className="bg__light__grey">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-md-3">
              <Img src={InTheLand} alt="In the land of Gods and Monsters" />
            </div>
          </div>
        </Chunky>
      </div>

      <div className="bg__dark__navy">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-md-3">
              <Img
                src={WhenIStand}
                alt="when I stand before God at the end of my life"
              />
            </div>
          </div>
        </Chunky>
      </div>

      <div className="bg__light__grey">
        <Chunky>
          <div className="row">
            <Img src={TwoPosters} alt="" />
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="small-spacer"></div>
        <div className="row">
          <Img src={CloseUpPoster} alt="" />
        </div>
        <div className="small-spacer"></div>
        <div className="small-spacer"></div>
      </Chunky>

      <div className="bg__dark__navy">
        <Chunky>
          <div className="row">
            <div className="col col-md-9">
              <Img src={HOD} alt="" />
            </div>
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="row">
          <div className="col col-md-9 offset-md-3">
            <Img src={Sketches} alt="" />
          </div>
        </div>
      </Chunky>

      {/*<Chunky>
        <div className="row">
          <div className="col-md-6" >
            <img src={Poster1} alt="" />
          </div>
          <div className="col-md-6 ">
            <img src={Poster2} alt="" />
          </div>
        </div>
        <div className="small-spacer"></div>
      </Chunky>*/}
    </MainTemplate>
  );
}
