import React from "react";
import { config } from "@/config/index.js";
import { Chunky, ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";
import { Credits } from "@/components/credits";
import { Link } from "@/components/link";
import { ArrowRight } from "lucide-react";
import { LazyConsoleAnimation, type ConsoleAnimationName } from "@/projects/latch-console/LazyAnimation";
import { CatalogIcon } from "@/projects/latch-console/vendor/components/icons/navbarIcons/catalog";
import { DataIcon } from "@/projects/latch-console/vendor/components/icons/navbarIcons/data";
import { PlotsIcon } from "@/projects/latch-console/vendor/components/icons/navbarIcons/plots";
import { PodIcon } from "@/projects/latch-console/vendor/components/icons/navbarIcons/pods";
import { WorkflowIcon } from "@/projects/latch-console/vendor/components/icons/navbarIcons/workflows";

// Four console screens (Workflows with its info sidebar, Pods, Data, Registry) laid flat in offset
// rows and turned -30°, after the Spok card (capture-console/brick); 2x, 15:8 like the other headers.
import HeroImage from "@/images/latch-console/latch-console-hero.webp";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `LatchBio Console — ${config.TITLE_BASE}`,
};

/** The console's components, with the icons its own nav uses for them. */
type Component = "data" | "registry" | "workflows" | "pods" | "plots";
const COMPONENT: Record<Component, { name: string; Icon: React.ComponentType<{ className?: string }> }> = {
  data: { name: "Data", Icon: DataIcon },
  registry: { name: "Registry", Icon: CatalogIcon },
  workflows: { name: "Workflows", Icon: WorkflowIcon },
  pods: { name: "Pods", Icon: PodIcon },
  plots: { name: "Plots", Icon: PlotsIcon },
};

/** One animation per band, alternating sides like the other case studies, under a quiet label. */
type Item = {
  name: ConsoleAnimationName;
  parts: Component[];
  /** A phrase in the caption to link (its first occurrence), e.g. to a related case study. */
  link?: { text: string; href: string };
} & (
  | { caption: string; why?: never; how?: never }
  | { caption?: never; why: string; how: string }
);

const COMPONENTS: Item[] = [
  { name: "data", parts: ["data"], caption:
      "Data keeps the input and output files of every workflow, and it has viewers built in. For example, a BAM file opens in IGV, a genome browser that shows its sequencing reads aligned to a reference genome.",
  },
  { name: "registry", parts: ["registry"], caption:
      "Registry replaces the Google Sheets and Excel files that labs use for sample data. Each sample record links to the files for that sample in Data.",
  },
  { name: "workflows", parts: ["workflows"], caption:
      "Each uploaded workflow gets a default form, with the right input for each parameter type. Pipeline authors can add a rich layout on top, with sections and parameter forks. Scientists run the pipeline from the form, without the command line.",
  },
  { name: "pods", parts: ["pods"], caption:
      "Scientists lost time when they set up their own machines on AWS, and they lost money on machines they forgot to stop. A pod starts from the browser in one click, with JupyterLab or RStudio ready. It can stop automatically, so a forgotten pod does not continue to cost money.",
  },
  { name: "plots", parts: ["plots"], link: { text: "h5ad viewer", href: "/work/h5ad-viewer" }, caption:
      "Plots is a notebook for downstream analysis. Its interactive widgets, such as the h5ad viewer, let scientists examine their data without plotting code. Latch Agent writes and runs the analysis code from a request in plain language.",
  },
];

// Each connection says why it had to exist (what scientists did before it) and what it changed;
// the demo beside it shows the change. Written roughly to ASD-STE100: plain literal words, active
// voice, one idea per sentence. DRAFT COPY: the "before" workflows are Nathan's to confirm.
const CONNECTIONS: Item[] = [
  {
    name: "registry-data",
    parts: ["registry", "data"],
    why: "Labs kept sample data in spreadsheets, and the sequencing files were in cloud buckets. Scientists matched each sample to its files by hand, from the file names.",
    how: "The lab connects its cloud bucket to Data, so the files stay where they are. Each Registry record links to the files for its sample, so the sample data and its files stay together.",
  },
  {
    name: "registry-workflows",
    parts: ["registry", "workflows"],
    why: "To start a pipeline, scientists exported sample data and pasted file paths into a samplesheet CSV. One typo in that file made the run fail.",
    how: "Scientists import rows from the Registry into the samplesheet of the workflow. The rows come from records that are already correct, so there are no paths to type.",
  },
  {
    name: "data-pods",
    parts: ["data", "pods"],
    why: "Some analysis needs a large machine, with dozens of cores and hundreds of gigabytes of memory. On a cloud machine they set up themselves, scientists had to copy the data onto it and copy the results back.",
    how: "Each pod connects to Latch Data at /ldata. A 64-core machine starts with all the files in place, and it writes its results directly back to Data.",
  },
  {
    name: "data-plots",
    parts: ["data", "plots"],
    why: "After a pipeline run, scientists often downloaded the results and did the last analysis steps on a laptop. That work was rarely saved back where the team could see it.",
    how: "A Plots notebook can open any file in Data. The last analysis steps happen next to the results of the workflow, where the team can see them.",
  },
];

/** The caption with its link phrase (first occurrence) as an inline link. */
function withLink(text: string, link?: Item["link"]): React.ReactNode {
  const i = link ? text.indexOf(link.text) : -1;
  if (!link || i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <Link href={link.href} inline>
        {link.text}
      </Link>
      {text.slice(i + link.text.length)}
    </>
  );
}

function Band({
  items,
}: {
  items: Item[];
}) {
  return (
    <>
      {items.map((item, i) => {
        const title = item.parts.map((p) => COMPONENT[p].name).join(" → ");
        return (
        <React.Fragment key={item.name}>
          {i > 0 && <div className="small-spacer"></div>}
          {/* The text keeps one left edge, the section intro's column, all the way down the page;
              the screens share their own left edge, a column further out. */}
          <div className="row">
            <div className="col col-lg-10 offset-lg-1">
              <p className="console-anim__label">
                {/* Each component with its icon from the console's nav; connections joined by an arrow. */}
                <span className="console-anim__title" aria-label={title}>
                  {item.parts.map((p, j) => {
                    const { name, Icon } = COMPONENT[p];
                    return (
                      <React.Fragment key={p}>
                        {j > 0 && <ArrowRight className="console-anim__arrow" aria-hidden strokeWidth={1.5} />}
                        <span className="console-anim__part" aria-hidden>
                          <Icon className="console-anim__icon" />
                          {name}
                        </span>
                      </React.Fragment>
                    );
                  })}
                </span>
                {item.caption != null && <span className="console-anim__caption">{withLink(item.caption, item.link)}</span>}
              </p>
              {item.why != null && (
                <dl className="console-anim__why">
                  <div>
                    <dt>The gap</dt>
                    <dd>{item.why}</dd>
                  </div>
                  <div>
                    <dt>The bridge</dt>
                    <dd>{item.how}</dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
          <div className="row">
            <div className="col col-lg-10">
              <LazyConsoleAnimation name={item.name} label={`${title}: ${item.caption ?? item.how}`} />
            </div>
          </div>
        </React.Fragment>
        );
      })}
    </>
  );
}

// DRAFT COPY, in the h5ad page's explanatory voice: rewrite in your own words. Facts from Nathan:
// sole designer for 4 years, with a PM and a team of engineers; thousands of scientists at
// hundreds of companies.
export default function Page() {
  return (
    <MainTemplate pageName="latchbio__console">
      <Hero heroImg={HeroImage}>
        <p className="smalls">Project</p>
        <h1>LatchBio Console</h1>
      </Hero>

      <ChunkyIndent className="chunky__block--lead-in">
        <div className="row">
          <div className="col-md-7">
            <h3>One workspace for a lab&apos;s data, samples, pipelines, compute and analysis.</h3>
            <hr className="tick" />
            <p>
              Modern biology depends on data. One sequencing experiment can make hundreds of
              gigabytes of files. To get a result from those files, a lab needs a set of tools: a
              place to keep the files, a record of the sample for each file, pipelines to process
              them, machines to analyze them, and notebooks to plot them. Most labs connect these
              tools themselves, with scripts, spreadsheets and the console of a cloud provider.
            </p>
            <p>
              The LatchBio Console puts all of these tools in one place.
            </p>
            <p>
              I was the sole designer of the console for four years. I worked with a product
              manager and a team of engineers. I designed most parts of the console. I also built a
              lot of its front end together with the engineering team. Thousands of scientists at
              hundreds of companies used it.
            </p>
          </div>
          <div className="col col-md-4 offset-md-1">
            {/* Team removed for now (was: Product Manager, Engineering team); add it back with names. */}
            <Credits
              groups={[
                { label: "Company", people: [{ name: "LatchBio" }] },
                { label: "Role", people: [{ name: "Sole Designer", role: "Design Engineer" }] },
              ]}
            />
          </div>
        </div>
      </ChunkyIndent>

      {/* The five components, each on its own. */}
      <div className="bg__lightest__grey container_bg">
        <ChunkyIndent className="chunky__block--lead-in">
          <div className="row">
            <div className="col-md-7">
              <h2>Five components, one for each tool a lab used to stitch together</h2>
              <p>
                The goal was to bring every tool a lab uses to process its data into one place, instead
                of several systems that don&apos;t talk to each other. The console does that with five
                components: Data, Registry, Workflows, Pods and Plots.
              </p>
            </div>
          </div>
        </ChunkyIndent>
        <Chunky className="chunky__block--flush-top">
          <Band items={COMPONENTS} />
        </Chunky>
      </div>

      {/* Where they meet. */}
      <ChunkyIndent className="chunky__block--even">
        <div className="row">
          <div className="col-md-7">
            <h2>Together, they connect to enable a scientist&apos;s work end to end</h2>
          </div>
        </div>
      </ChunkyIndent>
      <div className="bg__lightest__grey container_bg">
        <Chunky>
          <Band items={CONNECTIONS} />
          <div className="small-spacer"></div>
          <p className="console-anim__credit">
            Spatial data: Adult Mouse Brain (Coronal) Visium, 10x Genomics, CC BY 4.0. All other
            names and files are demo data.
          </p>
        </Chunky>
      </div>

      {/* Closing: one user's words about the console. */}
      <ChunkyIndent className="chunky__block--even">
        <div className="row">
          <div className="col-md-10">
            <figure className="console-quote">
              <blockquote>
                <p>
                  <span className="console-quote__mark" aria-hidden="true">
                    &ldquo;
                  </span>
                  I have tried many platforms&nbsp;&hellip; but Takara Bio [powered by Latch] is
                  the most intuitive.&rdquo;
                </p>
              </blockquote>
              <figcaption>
                <span className="console-quote__name">Xuhuai Ji</span>
                <span>Genomics Director, Stanford University</span>
                <span className="console-quote__note">
                  We white-labeled the console for Takara Bio customers.
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </ChunkyIndent>
    </MainTemplate>
  );
}
