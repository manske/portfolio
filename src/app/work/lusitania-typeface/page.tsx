import React from "react";
import { config } from "@/config/index.js";
import CloseUpPoster from "@/images/lusitania-typeface/close-up-poster.jpg";
import Glyphs from "@/images/lusitania-typeface/glyphs.svg";
import HOD from "@/images/lusitania-typeface/hod.svg";
import InTheLand from "@/images/lusitania-typeface/in-the-land.png";
import HeroImage from "@/images/lusitania-typeface/lusitania-hero.jpg";
import TwoPosters from "@/images/lusitania-typeface/posters-b&w.jpg";
import Sketches from "@/images/lusitania-typeface/sketches.jpg";
import WhenIStand from "@/images/lusitania-typeface/when-i-meet.png";

import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import type { Metadata } from "next";
import { Link } from "@/components/link";

export const metadata: Metadata = {
  title: `Lusitania Typeface — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="lusitania__typeface">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Lusitania Typeface</h1>
      </Hero>

      <Chunky>
        <div className="row">
          <div className="col col-md-7 offset-md-1">
            <h3>A modern serif typeface</h3>
            <hr className="tick" />
            <p>
              An attempt of mine at type design which gets its namesake from the{" "}
              <a
                href="https://en.wikipedia.org/wiki/RMS_Lusitania"
                target="_blank"
                rel="noreferrer"
              >
                Lusitania
              </a>
              , a civilian British ocean liner which was sunk by a German U-boat
              during WWI. The incident is cited as a major reason why the U.S.
              joined the war on the side of the Allies.{" "}
            </p>
          </div>
        </div>
        <div className="small-spacer"></div>
        <div className="row">
          <div className="col col-md-8 offset-md-2">
            <img src={Glyphs.src} alt="" />
          </div>
        </div>
        <div className="small-spacer"></div>
      </Chunky>

      <div className="bg__light__grey">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-md-3">
              <img src={InTheLand.src} alt="In the land of Gods and Monsters" />
            </div>
          </div>
        </Chunky>
      </div>

      <div className="bg__dark__navy">
        <Chunky>
          <div className="row">
            <div className="col col-md-6 offset-md-3">
              <img
                src={WhenIStand.src}
                alt="when I stand before God at the end of my life"
              />
            </div>
          </div>
        </Chunky>
      </div>

      <div className="bg__light__grey">
        <Chunky>
          <div className="row">
            <img src={TwoPosters.src} alt="" />
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="small-spacer"></div>
        <div className="row">
          <img src={CloseUpPoster.src} alt="" />
        </div>
        <div className="small-spacer"></div>
        <div className="small-spacer"></div>
      </Chunky>

      <div className="bg__dark__navy">
        <Chunky>
          <div className="row">
            <div className="col col-md-9">
              <img src={HOD.src} alt="" />
            </div>
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="row">
          <div className="col col-md-9 offset-md-3">
            <img src={Sketches.src} alt="" />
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
