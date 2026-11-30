import * as React from "react";
import cls from "./browserFrame.module.css";

/**
 * A minimal browser window for showcasing screens: a thin toolbar with three dots and a URL
 * pill, rounded corners and a soft shadow. Children fill the viewport below the toolbar.
 * `url` can be a node, so callers can animate it.
 */
export function BrowserFrame({
  url,
  children,
  className,
  style,
  viewportClassName,
  viewportStyle,
}: {
  url?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  viewportClassName?: string;
  viewportStyle?: React.CSSProperties;
}) {
  return (
    <div className={`${cls.frame} ${className ?? ""}`} style={style}>
      <div className={cls.bar} aria-hidden>
        <span className={cls.dots}>
          <i />
          <i />
          <i />
        </span>
        {url != null && <span className={cls.url}>{url}</span>}
      </div>
      <div className={`${cls.viewport} ${viewportClassName ?? ""}`} style={viewportStyle}>
        {children}
      </div>
    </div>
  );
}
