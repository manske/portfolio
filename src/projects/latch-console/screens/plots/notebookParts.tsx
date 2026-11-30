// Small console components the notebook page uses, with the console's markup and classes:
// Tooltip's container (components/tooltip, JSS), SplitButton (components/button/splitAction),
// JellyBean (components/jellybean), UnderlineTab (components/underlineTab) and the
// DropdownPortal anchor (components/dropdown). Closed dropdowns and hidden tooltips render
// nothing in the console either, so only the anchors are here.
import classNames from "classnames";
import * as React from "react";

import { Button, ButtonProps } from "../../vendor/components/button";
import split from "../../vendor/components/button/splitAction/index.module.css";
import dropdown from "../../vendor/components/dropdown/index.module.css";
import bean from "../../vendor/components/jellybean/index.module.css";
import underline from "../../vendor/components/underlineTab/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import jss from "./jss.module.css";

/** Tooltip's always-rendered container (alignIcon "center"). */
export function Tip({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={classNames(jss.tipContainer, jss.tipCenter, className)}>{children}</div>;
}

/** DropdownPortal's anchor around its control. */
export function Portal({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={classNames(dropdown["portal-container"], className)}>{children}</div>;
}

export function SplitButton({
  variant = "primary",
  size,
  iconLeft,
  disabled,
  className,
  primaryClassName,
  children,
  "data-testid": testId,
}: {
  variant?: "primary" | "secondary" | "text" | "link" | "white";
  size?: ButtonProps["size"];
  iconLeft?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  primaryClassName?: string;
  children?: React.ReactNode;
  "data-testid"?: string;
}) {
  return (
    <div
      className={classNames(split["split-button-container"], className, {
        [split[variant]]: !disabled,
        [split["disabled"]]: disabled,
      })}
      data-testid={testId}
    >
      <Button
        variant={variant}
        size={size}
        iconLeft={iconLeft}
        disabled={disabled}
        className={classNames(split["primary-button"], primaryClassName)}
      >
        {children}
      </Button>
      <div className={split["divider-tick"]} />
      <Portal>
        <Button
          className={split["secondary-actions-button"]}
          variant={variant}
          size={size}
          disabled={disabled}
          isDropdown
        />
      </Portal>
    </div>
  );
}

type Flavor = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

export function JellyBean({
  flavor = "neutral",
  iconLeft,
  hover = false,
  className,
  children,
}: {
  flavor?: Flavor;
  iconLeft?: React.ReactNode;
  /** It has an onClick (the console adds the hover style then). */
  hover?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={classNames(
        bean["bean"],
        bean[flavor],
        { [bean["has-hover"]]: hover, [bean["no-text"]]: children == null },
        className,
      )}
    >
      {iconLeft}
      {children}
    </div>
  );
}

export function UnderlineTab({ active, children }: { active?: boolean; children: React.ReactNode }) {
  return (
    <div className={underline.tab} data-active={active || undefined}>
      <Button className={underline.control} variant={active ? "link" : "text"} size="tiny">
        {children}
      </Button>
    </div>
  );
}

export const fontDetail = theme["fontDetail"];
