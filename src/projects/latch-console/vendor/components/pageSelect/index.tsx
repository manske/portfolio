// GENERATED copy of console src/components/pageSelect/index.tsx (scripts/sync-console-styles.mjs). Do not edit.
import * as Icon from "lucide-react";
import * as React from "react";

import { Button, ButtonProps } from "../button";

import cls from "./index.module.css";

export const PageSelect = function PageSelect(props: {
  nextPage: () => void;
  prevPage: () => void;
  leftEnabled: boolean;
  rightEnabled: boolean;
  buttonSize?: ButtonProps["size"];
  statusString?: string;
}) {
  const {
    nextPage,
    prevPage,
    leftEnabled,
    rightEnabled,
    buttonSize,
    statusString,
  } = props;

  return (
    <div className={cls["container"]}>
      {statusString != null && (
        <div className={cls["spaced-member"]}>
          <p className={cls["text"]}>{statusString}</p>
        </div>
      )}
      <div className={cls["member"]}>
        <Button
          iconLeft={<Icon.ChevronLeft />}
          key="pageSelectLeft"
          variant="link"
          size={buttonSize}
          onClick={prevPage}
          disabled={!leftEnabled}
        />
      </div>
      <div className={cls["member"]}>
        <Button
          iconLeft={<Icon.ChevronRight />}
          key="pageSelectRight"
          variant="link"
          size={buttonSize}
          onClick={nextPage}
          disabled={!rightEnabled}
        />
      </div>
    </div>
  );
};
