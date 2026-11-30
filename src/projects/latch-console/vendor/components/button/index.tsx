// GENERATED copy of console src/components/button/index.tsx (scripts/sync-console-styles.mjs). Do not edit.
import classnames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { undefIf } from "../../utils";

import { DragCallbacks } from "../../types/dragAndDrop";

import cls from "./index.module.css";

export interface AnchorOptions {
  href?: string;
  rel?: string;
  target?: "_self" | "_blank" | "_parent" | "_top";
}

export interface ButtonStates {
  pressed?: boolean;
  variant?: "primary" | "secondary" | "text" | "link" | "white";
  disabled?: boolean;
  danger?: boolean;
  dangerOnHover?: boolean;
  warning?: boolean;
  warningOnHover?: boolean;
  size?: "tiny" | "sm" | "md" | "lg" | "custom";
  /** `square` is the 4px default; `pill` is fully rounded (filters, toggles). */
  shape?: "square" | "pill";
}

export interface ButtonProps extends AnchorOptions, ButtonStates {
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  noMinWidth?: boolean;
  noStyle?: boolean;

  tabIndex?: number;
  autofocus?: boolean;
  title?: string; // todo(manske): add proper tooltips
  ariaLabel?: string;
  "aria-expanded"?: React.AriaAttributes["aria-expanded"];
  "aria-pressed"?: React.AriaAttributes["aria-pressed"];
  "aria-controls"?: React.AriaAttributes["aria-controls"];

  isDropdown?: boolean;
  stopPropagation?: boolean;

  children?: React.ReactNode;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;

  onClick?: React.MouseEventHandler;
  onContextMenu?: React.MouseEventHandler;
  drag?: DragCallbacks;
  onMouseEnter?: React.MouseEventHandler;
  onMouseLeave?: React.MouseEventHandler;
  onKeyDown?: React.KeyboardEventHandler;

  "data-label"?: string;
  "data-testid"?: string;
  type?: "button" | "submit" | "reset";
}

export const Button = ({
  id,
  disabled = false,
  autofocus = false,
  onClick,
  onContextMenu,
  size = "sm",
  shape = "square",
  variant = "primary",
  isDropdown = false,
  ariaLabel,
  "aria-expanded": ariaExpanded,
  "aria-pressed": ariaPressed,
  "aria-controls": ariaControls,
  noStyle = false,
  stopPropagation = false,
  children,
  iconLeft,
  iconRight,
  href,
  target,
  rel,
  style,
  type,
  danger,
  dangerOnHover,
  warning,
  warningOnHover,
  pressed,
  noMinWidth,
  className,
  tabIndex,
  title,
  drag,
  "data-label": dataLabel,
  "data-testid": dataTestId,
  onMouseEnter,
  onMouseLeave,
  onKeyDown,
}: ButtonProps) => {
  const sizeClasses = React.useMemo(
    () => ({
      lg: cls["lg"],
      md: cls["md"],
      sm: cls["sm"],
      tiny: cls["tiny"],
      custom: undefined,
    }),
    [],
  );

  const variantClasses = {
    secondary: cls["secondary"],
    link: cls["link"],
    text: classnames(cls["link"], cls["text"]),
    primary: cls["primary"],
    white: cls["white"],
  };

  const [isPressed, setIsPressed] = React.useState(false);

  React.useEffect(() => {
    if (!isPressed) return;

    const releaseOnMouseUp = (event: MouseEvent) => {
      if (event.button !== 0) return;
      setIsPressed(false);
    };
    const releaseOnDragStart = () => setIsPressed(false);

    document.addEventListener("mouseup", releaseOnMouseUp);
    document.addEventListener("dragstart", releaseOnDragStart);
    return () => {
      document.removeEventListener("mouseup", releaseOnMouseUp);
      document.removeEventListener("dragstart", releaseOnDragStart);
    };
  }, [isPressed]);

  const doClick = React.useCallback(
    (event: React.MouseEvent<Element, MouseEvent>) => {
      if (onClick === undefined) return;
      if (stopPropagation) event.stopPropagation();

      onClick(event);
      event.stopPropagation();
    },
    [onClick, stopPropagation],
  );

  const doMouseDown = React.useCallback(
    (e: React.MouseEvent) => {
      if (disabled) return;
      if (e.button !== 0) return;
      setIsPressed(true);
    },
    [setIsPressed, disabled],
  );
  const doMouseUp = React.useCallback((event: React.MouseEvent) => {
    if (event.button !== 0) return;
    setIsPressed(false);
  }, []);

  const isSquare = children == null && (iconRight == null || iconLeft == null);

  const Component: keyof React.JSX.IntrinsicElements =
    href != null || target != null || rel != null ? "a" : "button";

  const btnRef = React.useRef<HTMLButtonElement & HTMLAnchorElement>(null);

  return (
    <Component
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus={autofocus}
      id={id}
      onClick={doClick}
      onContextMenu={onContextMenu}
      onMouseDown={doMouseDown}
      onMouseUp={doMouseUp}
      style={style}
      type={type}
      className={classnames(
        cls["button"],
        undefIf(noStyle, variantClasses[variant]),
        sizeClasses[size],
        {
          [cls["danger"]]: danger || dangerOnHover,
          [cls["danger-on-hover"]]: dangerOnHover,
          [cls["warning"]]: warning || warningOnHover,
          [cls["warning-on-hover"]]: warningOnHover,
          [cls["pressed"]]: isPressed || pressed === true,
          [cls["no-min-width"]]: noMinWidth ?? false,
          [cls["square"]]: isSquare,
          [cls["pill"]]: shape === "pill",
          [cls["disabled"]]: disabled,
        },
        className,
      )}
      disabled={disabled}
      tabIndex={tabIndex}
      href={undefIf(disabled, href)}
      ref={btnRef}
      target={target}
      rel={rel ?? undefIf(target !== "_blank", "noreferrer")}
      title={title}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      aria-controls={ariaControls}
      data-label={dataLabel}
      data-testid={dataTestId}
      draggable={drag != null}
      onDragStart={drag?.start}
      onDragEnd={drag?.end}
      onDragOver={drag?.over}
      onDragLeave={drag?.leave}
      onDrop={drag?.drop}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onKeyDown={onKeyDown}
    >
      {iconLeft}
      {children}
      {!isDropdown && iconRight}
      {isDropdown && (
        <span className={cls["dropdown-carrot"]}>
          <Icon.ChevronDown />
        </span>
      )}
    </Component>
  );
};
