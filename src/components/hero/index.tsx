

import type { StaticImageData } from "next/image";
import { Img } from "@/components/img";

export const Hero = function Hero(props: {
  heroImg?: StaticImageData;
  children?: React.ReactNode;
}): JSX.Element {
  return (
    <div className="hero__sec">
      <div className="container container-mw-xl chunky__hero">
        <div className="row">
          <div className="col col-lg-10 offset-lg-1">{props.children}</div>
        </div>
      </div>
      {props.heroImg !== undefined && (
        <div className="container container-mw-xl hero__image">
          <Img src={props.heroImg} alt="large graphic" />
        </div>
      )}
      {props.heroImg != null && <div className="hero__back"></div>}
    </div>
  );
};
