import React from "react";
import { config } from "@/config/index.js";
import HeroImage from "@/images/clipping-magic-app/clipping-magic-app-hero-image.png";
import DesignMainMobile from "@/images/clipping-magic-app/cm-app-design-main-mobile.jpg";
import DesignMain from "@/images/clipping-magic-app/cm-app-design-main.png";
import DesignSubMobile from "@/images/clipping-magic-app/cm-app-design-sub-app-mobile.jpg";
import DesignSub from "@/images/clipping-magic-app/cm-app-design-sub-app.png";
import DesignSystem from "@/images/clipping-magic-app/cm-app-design-system.png";
import Onboarder from "@/images/clipping-magic-app/cm-onboarder-design.jpg";
import Iconography from "@/images/clipping-magic-app/iconography-samples.png";
import IconographyPixels from "@/images/clipping-magic-app/pixel-perfect-iconography.png";
import OnboarderUserFlow from "@/images/clipping-magic-app/user-flow-org.svg";

import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import type { Metadata } from "next";
import { Link } from "@/components/link";
import { Video } from "@/components/video";

export const metadata: Metadata = {
  title: `ClippingMagic Webapp — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="work">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project </p>
        <h1>Clipping Magic Webapp</h1>
      </Hero>

      <ChunkyIndent>
        <div className="row">
          <div className="col-md-7">
            <h3>Clipping Magic is an online background removal app. </h3>
            <hr className="tick" />
            <p>
              It’s faster and more intuitive to use than Photoshop which makes
              it a popular choice for many e-commerce businesses. Recently it
              has encountered more competition from other online providers and
              needed a redesign that would help reflect and keep its dominate
              position in the market. This is the webapp portion of the
              redesign.
            </p>
          </div>
        </div>
      </ChunkyIndent>

      <Chunky>
        <div className="row">
          <div className="col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <h2>Design Update</h2>
                <p>
                  The redesign for the desktop version was primarily a styling
                  update. Things mostly kept the same structure, but got a new
                  veneer. Small UX updates were made where appropriate.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-8">
            <img className="wireframe__lighter" src={DesignMain.src} alt="" />
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-8 offset-md-4">
            <img className="wireframe__lighter" src={DesignSub.src} alt="" />
          </div>
        </div>
      </Chunky>
      <Chunky>
        <div className="row">
          <div className="col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <h3>Making it more responsive </h3>
                <p>
                  The previous implimentation had several bugs when viewed on
                  mobile screens. Thus the redesign to the responsiveness of the
                  webapp had structural changes to it, as well as the visual
                  changes.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-6">
            <img src={DesignSubMobile.src} alt="" />
          </div>
          <div className="col-md-6">
            <img src={DesignMainMobile.src} alt="" />
          </div>
        </div>
        <div className="row">
          <div className="col-md-10 offset-lg-1">
            <div className="row some__margin">
              <div className="col-md-7">
                <p>
                  Only a tiny amount of our users used the tool on a mobile
                  device, but we still wanted to support mobile, so we went for
                  a desktop first approach. Everything that could be done on the
                  desktop version could be done on mobile, but we didn’t spend
                  the time to truly optimize the experience for mobile.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-12 col-lg-10 offset-lg-1">
            <Video name="mobile-ui-example"></Video>
          </div>
        </div>
      </Chunky>

      <Chunky>
        <div className="row">
          <div className="col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <h2>Design System</h2>
                <p>
                  I created a design system for the app that would be flexible,
                  compact, and work on a variety of screens.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12">
            <img
              src={DesignSystem.src}
              alt="Design system components for Clipping Magic App"
            />
          </div>
        </div>
      </Chunky>

      <Chunky>
        <div className="row">
          <div className="col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <h2>Iconography</h2>
                <p>
                  Each icon used on the webapp was optimized to be pixel
                  perfect. This was to ensure they were comprehensible and
                  looked great on any pixel density screen.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-10 offset-md-1">
            <img src={Iconography.src} alt="" />
          </div>
          <div className="col-md-10 offset-md-1">
            <img src={IconographyPixels.src} alt="" />
          </div>
        </div>
        <div className="row some__margin margin__collapse__50">
          <div className="col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <p>
                  I also added in some fun little micro interactions where I
                  could. When I updated the save icon paradigm, I also added in
                  a little micro interaction.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12">
            <Video name="saver"></Video>
          </div>
        </div>
      </Chunky>

      <Chunky>
        <div className="row">
          <div className="col col-md-10 offset-lg-1">
            <div className="row">
              <div className="col-md-7">
                <h2>Onboarding UX</h2>
                <p>
                  We decided to switch the onboarding paradigm from an intro
                  video to a paradigm that walked new users through the basics
                  of the tool. It was kept as short and simple as possible, but
                  would ensure that all new users would understand the basics.{" "}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-10 offset-md-1">
            <img className="wireframe__lighter" src={Onboarder.src} alt="" />
          </div>
        </div>
        <div className="row some__margin">
          <div className="col-md-12">
            <img src={OnboarderUserFlow} alt="" />
          </div>
        </div>
      </Chunky>
    </MainTemplate>
  );
}
