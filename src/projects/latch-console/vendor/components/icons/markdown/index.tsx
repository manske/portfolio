// Copy of console src/components/icons/markdown/index.tsx (hand-copied for the agent's markdown-cell action).
import classNames from "classnames";
import * as React from "react";

import { latchIconClassName } from "../latchIcons";

export const Markdown = (props: {
  className?: string;
  style?: React.CSSProperties;
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={classNames(props.className, latchIconClassName)}
      style={props.style}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M21.4313 5C22.2981 5 23.0136 5.71544 22.9998 6.58222V17.1763C22.9998 18.043 22.2981 18.7585 21.4176 18.7585H2.58222C1.71544 18.7585 1 18.043 1 17.1625V6.58222C1 5.71544 1.71544 5 2.58222 5H21.4313ZM13.3826 16.0068V7.7517H10.6309L8.56716 10.5034L6.50339 7.7517H3.7517V16.0068H6.50339V11.8792L8.56716 14.5209L10.6309 11.8792V16.0068H13.3826ZM17.4964 16.6947L21 12H19V7.7459H16V12H14L17.4964 16.6947Z"
        fill="currentcolor"
      />
    </svg>
  );
};
