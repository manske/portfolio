import React from "react";
import { config } from "@/config/index.js";
import Me from "@/images/about/nathan-manske.jpg";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import AirportMock from "@/images/delta/airport-mockup-delta-ani.jpg";
import HeroImage from "@/images/delta/delta-air-lines-hero-image.jpg";
import MclpFullSite from "@/images/delta/delta-mclp-full-site.webp";
import MclpMobile from "@/images/delta/delta-mclp-mobile.jpg";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Video } from "@/components/video";
import { Credits } from "@/components/credits";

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
              I made animations and a webpage to promote the Delta SkyMiles
              credit cards. Below are examples from different advertising
              campaigns for Delta.
            </p>
          </div>
          <div className="col-md-4 offset-md-1">
            <Credits
              groups={[
                {
                  label: "Creative Directors",
                  people: [{ name: "Eric Weiss" }, { name: "Zaar Taha" }],
                },
                { label: "Agency", people: [{ name: "Riley Hayes" }] },
              ]}
            />
          </div>
        </div>
      </ChunkyIndent>

      <Chunky>
        <div className="row">
          <div className="col col-md-6 offset-lg-1">
            <h2>Multi-Card Landing Page</h2>
            <p>
              The Multi-Card Landing Page shows each Delta SkyMiles credit
              card. Its goal is to get customers to choose a card with more
              benefits. The comparison of the cards was very important, so
              users had to be able to compare the cards on smaller mobile
              screens too. We chose a slide-through sticky navigation that
              moves between the comparison options.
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
