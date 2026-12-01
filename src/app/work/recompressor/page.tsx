import React from "react";
import { config } from "@/config/index.js";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import FullSite from "@/images/recompressor/recompressor-full-site.png";
import HeroImage from "@/images/recompressor/recompressor-hero-image.png";
import Mobile from "@/images/recompressor/recompressor-mobile.jpg";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Video } from "@/components/video";
import { Img } from "@/components/img";

export const metadata: Metadata = {
  title: `Recompressor — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="code__drawings">
      <Hero heroImg={HeroImage}>
        <p className="smalls">Project </p>
        <h1>Recompressor </h1>
      </Hero>

      <ChunkyIndent>
        <div className="row">
          <div className="col-md-7">
            <h3>Recompressor compresses images really well. </h3>
            <hr className="tick" />
            <p>
              Recompressor is mainly a content marketing site. People use the
              tool, and through it they find our main image processing
              products. I wanted the design of the tool to be very clean and
              simple, and I used well-crafted micro-interactions to get the
              attention of users.
            </p>
            <p>
              I was the designer. I also made mockups of parts of the UI in CodePen,
              for the developer to use as a reference. See the live site design{" "}
              <Link href="https://recompressor.com" target="_blank" inline>
                here
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="loader" width={1440} height={1080}></Video>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="toggler" width={1500} height={1080}></Video>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="paster" width={1440} height={1080}></Video>
          </div>
        </div>

        <div className="row some__margin">
          <div className="col col-md-10 offset-lg-1 col-m-12">
            <Video name="drag-and-dropper" width={1440} height={1080}></Video>
          </div>
        </div>
      </ChunkyIndent>

      <Chunky>
        <div className="row">
          <div className="col col-md-6 offset-lg-1">
            <h2>Site Design </h2>
            <p>
              The design of Recompressor is clean and simple, so that it is
              different from the cluttered and busy image compressors that
              already existed.
            </p>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-7">
            <Img className="wireframe__lighter" src={FullSite} alt="" />
          </div>
          <div className="col col-md-5">
            <Img src={Mobile} alt="" />
          </div>
        </div>
      </Chunky>
    </MainTemplate>
  );
}
