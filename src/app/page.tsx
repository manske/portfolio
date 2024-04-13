import Image from "next/image";
import styles from "./page.module.css";
import { WorkCardGrid } from "@/components/workCardGrid";
import { ChunkyIndent } from "@/components/layout";

export default function Home() {
  return (
    <>
      <ChunkyIndent className="hero_padding">
        <p className="smalls">
          Product Designer &amp; Developer,
          <br className="hidden" /> Introvert,
          <br className="hidden" /> Aspiring Himbo
        </p>
        <h1 className="larges title">
          I build
          <br className="hidden" /> digital
          <br className="hidden" /> products.
        </h1>
      </ChunkyIndent>

      <div className="chunky__block">
        <WorkCardGrid />
      </div>
    </>
  );
}
