import React from "react";
import { config } from "../../config/index.js";
import Me from "@/images/about/nathan-manske.jpg";
import { ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";

import type { Metadata } from "next";
import { Link } from "@/components/link";

export const metadata: Metadata = {
  title: `About — ${config.TITLE_BASE}`,
};

export default function Page() {
  return (
    <MainTemplate pageName="about">
      <Hero heroImg={Me.src}>
        <h1>About</h1>
        <p className="smalls">Let&apos;s break the ice </p>
      </Hero>

      <ChunkyIndent>
        <div className="row some__margin">
          <div className="col col-md-12">
            <h2 className="larges italic">Howdy!</h2>
            <p className="paragraph body__large">
              Name&apos;s Nathan Manske. I&apos;m a designer who sometimes
              develops. I love building digital products and interfaces that
              spark joy.
            </p>
            <p className="paragraph body__large">
              <em>
                I also have an{" "}
                <Link target="_blank" href="https://www.instagram.com/manskee/">
                  Instagram
                </Link>
                .
              </em>
            </p>
          </div>
        </div>
      </ChunkyIndent>
    </MainTemplate>
  );
}
