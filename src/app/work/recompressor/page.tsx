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

export const metadata: Metadata = {
  title: `Recompressor — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="code__drawings">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Recompressor </h1>
      </Hero>

      <ChunkyIndent>
        <div className="row">
          <div className="col-md-7">
            <h3>Recompressor compresses images really well. </h3>
            <hr className="tick" />
            <p>
              Primarily a content marketing site, its purpose is to have people
              use it and discover our main image processing products through it.
              I wanted to keep the design of the tool itself very clean and
              simple, but catch user&apos;s attention through well crafted
              micro-interactions.{" "}
            </p>
            <p>
              My role was as the designer, but I would mockup elements of the UI
              in CodePen to be referenced by the developer. Check out the live
              site design{" "}
              <Link href="https://recompressor.com" target="_blank">
                here
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="loader"></Video>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="toggler"></Video>
          </div>
        </div>
        <div className="row">
          <div className="col col-lg-6 offset-lg-3 col-m-8 offset-lg-2">
            <Video name="paster"></Video>
          </div>
        </div>

        <div className="row some__margin">
          <div className="col col-md-10 offset-lg-1 col-m-12">
            <Video name="drag-and-dropper"></Video>
          </div>
        </div>
      </ChunkyIndent>

      <Chunky>
        <div className="row">
          <div className="col col-md-6 offset-lg-1">
            <h2>Site Design </h2>
            <p>
              Clean and simple, the design for Recompressor is meant to set it
              apart from the cluttered and busy image compressors that already
              existed.{" "}
            </p>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-7">
            <img className="wireframe__lighter" src={FullSite.src} alt="" />
          </div>
          <div className="col col-md-5">
            <img src={Mobile.src} alt="" />
          </div>
        </div>
      </Chunky>
    </MainTemplate>
  );
}
