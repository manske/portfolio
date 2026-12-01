import type { StaticImageData } from "next/image";

/**
 * A plain <img> that knows its size. Passing the static import (not its .src) gives the browser the
 * image's width and height, so it reserves the right box before the file loads and the page below
 * does not jump. The site's `img { width: 100% }` rule sets the width; `height: auto` keeps the ratio.
 */
export const Img = ({
  src,
  alt = "",
  style,
  ...rest
}: { src: StaticImageData } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height">) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src.src} width={src.width} height={src.height} alt={alt} style={{ height: "auto", ...style }} {...rest} />
);
