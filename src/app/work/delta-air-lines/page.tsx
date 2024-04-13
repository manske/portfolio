import React from "react";
import { config } from "@/config/index.js";
import Me from "@/images/about/nathan-manske.jpg";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import AirportMock from "@/images/delta/airport-mockup-delta-ani.jpg";
import HeroImage from "@/images/delta/delta-air-lines-hero-image.jpg";
import MclpFullSite from "@/images/delta/delta-mclp-full-site.jpg";
import MclpMobile from "@/images/delta/delta-mclp-mobile.jpg";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Video } from "@/components/video";

export const metadata: Metadata = {
  title: `Delta Air Lines — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="code__drawings">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Delta Air Lines </h1>
      </Hero>

      <ChunkyIndent>
        <div className="row">
          <div className="col-md-7">
            <h3>
              Various digital media created for Delta Air Lines credit cards{" "}
            </h3>
            <hr className="tick" />
            <p>
              I had the opportunity to create animations and a webpage to help
              promote Delta’s SkyMiles credit cards. Here are some snapshots
              from various advertising campaigns produced for them.{" "}
            </p>
          </div>
          <div className="col-md-4 offset-lg-1">
            <p className="tinys">
              Creative Directors: Eric Weiss &amp; Zaar Taha
              <br />
              Agency: Riley Hayes
            </p>
          </div>
        </div>
      </ChunkyIndent>

      <Chunky>
        <div className="row">
          <div className="col col-md-6 offset-lg-1">
            <h2>Multi-Card Landing Page</h2>
            <p>
              The Multi-Card Landing Page was created to showcase each of
              Delta’s SkyMiles Credit Cards, with the intent of upselling
              customers on a card with even more benefits. Since the comparison
              of cards was such an important element, we had to create a
              paradigm that allowed users to compare each card even on smaller
              sized mobile screens. We ultimately settled on a slide through
              sticky navigation that would toggle through each comparison
              option.
            </p>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-7">
            <img className="wireframe__lighter" src={MclpFullSite.src} alt="" />
          </div>
          <div className="col col-md-5">
            <img src={MclpMobile.src} alt="" />
          </div>
        </div>
      </Chunky>

      <div className="container_bg bg_darker">
        <ChunkyIndent>
          <div className="row">
            <div className="col col-md-6">
              <h2>Interactive Social</h2>
            </div>
          </div>
          <div className="row some__margin">
            <div className="col col-md-12">
              <Video name="facebook-canvas"></Video>
            </div>
          </div>
        </ChunkyIndent>
      </div>

      <Chunky>
        <div className="row">
          <div className="col col-md-6 offset-lg-1">
            <h2>Animation</h2>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col col-md-10">
            <Video name="sky-club-airplane-animation"></Video>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col col-md-6 offset-md-6">
            <img src={AirportMock.src} alt="" />
          </div>
        </div>
        <div className="row some__margin">
          <div className="col col-md-10 offset-lg-1">
            <Video name="delta-facebook-carousel-animation"></Video>
          </div>
        </div>
      </Chunky>
    </MainTemplate>
  );
}
