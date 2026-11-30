// Not published: the leading "_" makes this a private folder, so Next builds no route for it.
// To publish it again: rename the folder to benchmarks-bio, and move
// src/projects/benchmarks-bio/unpublished/public-benchmarks-bio back to public/benchmarks-bio
// (the Pareto chart's provider logos). Its next/font JetBrains Mono imports also failed the
// production build on Next 14.1.4 (2026-11-29), so check that first.
import React from "react";
import { config } from "@/config/index.js";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";
import { Credits } from "@/components/credits";
import { SiteStage } from "@/projects/benchmarks-bio/SiteStage";
import { ThemeReel } from "@/projects/benchmarks-bio/ThemeReel";
import { InteractionBand } from "@/projects/benchmarks-bio/InteractionBand";

// The four category themes cascading, Overall to Biosecurity; 2x, 15:8 like the other headers.
import HeroImage from "@/images/benchmarks-bio/benchmarks-bio-hero.webp";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `benchmarks.bio — ${config.TITLE_BASE}`,
};

// DRAFT COPY: rewrite the intro in your own words. Below it the page is image-only: one band per
// piece of the site, each animating in.
export default function Page() {
  return (
    <MainTemplate pageName="benchmarks__bio">
      {/* Iowan Old Style for the live benchmarks.bio demos: the site's own Adobe Fonts kit. */}
      <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
      <link rel="stylesheet" href="https://use.typekit.net/ziw2egw.css" />
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project</p>
        <h1>benchmarks.bio</h1>
      </Hero>

      <ChunkyIndent className="chunky__block--lead-in">
        <div className="row">
          <div className="col-md-7">
            <h3>Making AI benchmark results for biology easy to read, and honest about what they mean.</h3>
            <hr className="tick" />
            <p>
              benchmarks.bio measures how well AI agents solve real biology problems: analysing
              single-cell and spatial data, designing therapeutics, and screening for biosecurity
              threats. Each task pairs real experimental data with a scientific goal and a score
              that can be checked.
            </p>
            <p>
              The results are dense. Dozens of models, several agent harnesses, more than a dozen
              benchmarks, and scores that each come with uncertainty. The site has to let someone
              see who leads at a glance, then read as deeply as they want without being misled.
            </p>
            <p>
              The design reference was a scientific paper, not a dashboard. Body text is set in a
              serif, Iowan Old Style with old-style figures, and the data in a monospace. Each chart
              sits on the page like a figure, under a plain label. There&apos;s no dashboard chrome:
              a white page, quiet rules, and colour only where it carries meaning. The people
              reading it read papers for a living, so it should feel like one they can trust.
            </p>
            {/* TODO: your role, e.g. design and front-end across the site: the leaderboards, charts, filters and navigation. */}
          </div>
          <div className="col col-md-4 offset-md-1">
            {/* TODO: confirm the role, the year, and add a "Team" group with names and roles. */}
            <Credits
              groups={[
                { label: "Company", people: [{ name: "LatchBio" }] },
                { label: "Role", people: [{ name: "Design Engineer" }] },
              ]}
            />
          </div>
        </div>
      </ChunkyIndent>

      {/* No copy below the intro; laid out like the other case studies. Screens sit on a tinted
          band (mockup-styler, alternating columns); components sit on a plate. */}
      <div className="bg__lightest__grey container_bg">
        <Chunky>
          <div className="row">
            <div className="col col-lg-10">
              <SiteStage />
            </div>
          </div>
          <div className="small-spacer"></div>
          <div className="row">
            <div className="col col-lg-10 offset-lg-2">
              <ThemeReel />
            </div>
          </div>
        </Chunky>
      </div>

      <Chunky>
        <div className="row">
          <div className="col col-md-8">
            <InteractionBand />
          </div>
        </div>
      </Chunky>
    </MainTemplate>
  );
}
