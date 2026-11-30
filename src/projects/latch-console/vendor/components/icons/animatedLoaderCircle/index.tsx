// GENERATED copy of console src/components/icons/animatedLoaderCircle/index.tsx (scripts/sync-console-styles.mjs). Do not edit.
import classNames from "classnames";
import * as React from "react";

import { undefIf } from "../../../utils";

import { latchIconClassName } from "../latchIcons";

import cls from "./index.module.css";

export const AnimatedLoaderCircle = function AnimatedLoaderCircle({
  className,
  style,
  animate,
  loaderOnly = false,
}: {
  className?: string;
  style?: React.CSSProperties;
  animate?: boolean;
  loaderOnly?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={classNames(className, latchIconClassName)}
      style={style}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        opacity={undefIf(loaderOnly, 0.5)}
        d="M3 12c-.552 0-1.005-.449-.95-.999.468-4.725 4.226-8.483 8.951-8.951.55-.055.999.398.999.95 0 .552-.45.993-.998 1.062-3.62.45-6.49 3.32-6.94 6.94C3.993 11.55 3.552 12 3 12z"
        fill="currentcolor"
        className={classNames({
          [cls["animate-rotate"]]: animate,
        })}
      />
      {!loaderOnly && (
        <rect x="7" y="7" width="10" height="10" rx="5" fill="currentcolor" />
      )}
    </svg>
  );
};
