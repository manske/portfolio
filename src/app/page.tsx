import Image from "next/image";
import styles from "./page.module.css";
import { WorkCardGrid } from "@/components/workCardGrid";
import { ChunkyIndent } from "@/components/layout";
import { config } from "@/config";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: `${config.TITLE_BASE}`,
};

export default function Home() {
  return (
    <>
      <ChunkyIndent className="hero_padding">
        <p className="smalls">
          Design Engineer, Introvert, Aspiring Himbo
        </p>
        <h1 className="larges title">
          I build digital things.
        </h1>
      </ChunkyIndent>

      <div className="chunky__block">
        <WorkCardGrid />
      </div>
    </>
  );
}
