"use client";

import classNames from "classnames";
import * as React from "react";

type RelPos = "top" | "bottom" | "left" | "right";

const relPosToTransform: Record<RelPos, string> = {
  top: "translateY(-100%)",
  bottom: "translateY(100%)",
  right: "translateX(100%)",
  left: "translateX(-100%)",
};

export const Link = ({
  target,
  href,
  children,
  className,
}: {
  target?: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) => {
  const [relativeMousePos, setRelativeMousePos] = React.useState<RelPos>("top");

  const linkRef = React.useRef<HTMLElement>(null);

  const doSetMousePos = React.useCallback(
    (ev: MouseEvent) => {
      const linkPos = linkRef.current?.getBoundingClientRect();
      if (linkPos == null) return;

      const centerY = linkPos.y + linkPos.height / 2;
      const centerX = linkPos.x + linkPos.width / 2;

      const deltaY = ev.clientY - centerY;
      const deltaX = ev.clientX - centerX;

      if (deltaY < 0 && Math.abs(deltaY) > Math.abs(deltaX)) {
        setRelativeMousePos("top");
        return;
      }

      if (deltaY > 0 && Math.abs(deltaY) > Math.abs(deltaX)) {
        setRelativeMousePos("bottom");
        return;
      }

      if (deltaX < 0) {
        setRelativeMousePos("left");
        return;
      }

      setRelativeMousePos("right");
    },
    [setRelativeMousePos]
  );

  React.useEffect(() => {
    window.addEventListener("mousemove", doSetMousePos);

    () => {
      window.removeEventListener("mousemove", doSetMousePos);
    };
  }, [doSetMousePos]);

  return (
    <span className={classNames("link", className)} ref={linkRef}>
      <a
        href={href}
        target={target}
        rel={target === "_blank" ? "noreferrer" : undefined}
      >
        {children}
      </a>
      <div
        style={
          {
            "--transform-direction": relPosToTransform[relativeMousePos],
          } as React.CSSProperties
        }
        className="link__bg__container"
      >
        <div className="link__bg" />
      </div>
    </span>
  );
};
