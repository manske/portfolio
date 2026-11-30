// Latch icons used on the parameters page, copied from the console (components/icons/sequenceFile,
// clearAll, loader). They're copied here rather than vendored because each imports the console's
// large latchIcons barrel; `icon lucide` is that barrel's latchIconClassName.
import classNames from "classnames";
import * as React from "react";

const latchIconClassName = classNames("icon", "lucide");

export const SequenceFile = (props: { className?: string }) => (
  <svg className={classNames(latchIconClassName, props.className)} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M3.9 1.9C4.4 1.3 5.2 1 6 1h8.5c.3 0 .5.1.7.3l5.5 5.5c.2.2.3.4.3.7V20c0 .8-.3 1.6-.9 2.1-.5.6-1.3.9-2.1.9H4c-.6 0-1-.4-1-1s.4-1 1-1h14c.3 0 .5-.1.7-.3.2-.2.3-.4.3-.7V9h-5c-.6 0-1-.4-1-1V3H6c-.3 0-.5.1-.7.3-.2.2-.3.4-.3.7v4c0 .6-.4 1-1 1s-1-.4-1-1V4c0-.8.3-1.6.9-2.1zM15 7V4l3 3h-3zM2 12c0-.6.4-1 1-1h1.8c1.7 0 3.2.7 4.2 2 1-1.3 2.5-2 4.2-2H16c.6 0 1 .4 1 1s-.4 1-1 1h-1v3h-2v-3c-1.3 0-2.4.8-3 2 .6 1.2 1.8 2 3.2 2h1.9c.6 0 1 .4 1 1s-.4 1-1 1h-1.9c-1.7 0-3.2-.7-4.2-2-1 1.3-2.5 2-4.2 2H2c-.6 0-1-.4-1-1s.4-1 1-1h1v-3h2v3c1.3 0 2.4-.8 3-2-.6-1.2-1.8-2-3.2-2H3c-.6 0-1-.4-1-1z"
      fill="currentcolor"
    />
  </svg>
);

export const ClearAll = (props: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={classNames(props.className, latchIconClassName)}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M21.7 3.8c.4.4.4 1 0 1.4l-2.3 2.3 2.3 2.3c.4.4.4 1 0 1.4-.4.4-1 .4-1.4 0L18 9l-2.3 2.2c-.4.4-1 .4-1.4 0-.4-.4-.4-1 0-1.4l2.3-2.3-2.3-2.3c-.4-.4-.4-1 0-1.4.4-.4 1-.4 1.4 0L18 6l2.3-2.2c.4-.4 1-.4 1.4 0zM3 4c-.6 0-1 .4-1 1s.4 1 1 1h8c.6 0 1-.4 1-1s-.4-1-1-1H3zM2 15c0-.6.4-1 1-1h18c.6 0 1 .4 1 1s-.4 1-1 1H3c-.6 0-1-.4-1-1zm0 5c0-.6.4-1 1-1h18c.6 0 1 .4 1 1s-.4 1-1 1H3c-.6 0-1-.4-1-1zm0-10c0-.6.4-1 1-1h8c.6 0 1 .4 1 1s-.4 1-1 1H3c-.6 0-1-.4-1-1z"
      fill="currentColor"
    />
  </svg>
);

/** components/icons/arrowInLibrary (the samplesheet's "From Registry" import). */
export const ArrowInLibrary = (props: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={classNames(props.className, latchIconClassName)}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5 2C5.55228 2 6 2.44772 6 3V12.5C5.36008 12.4995 4.72002 12.7443 4.23176 13.2343C4.14715 13.3192 4.06989 13.4087 4 13.5019V3C4 2.44772 4.44772 2 5 2ZM4 16.9981H2.99828C2.44923 16.9981 2 17.449 2 18C2 18.551 2.44923 19.0019 2.99828 19.0019H4H6H6.58211L5.29433 20.2943C4.905 20.685 4.905 21.3162 5.29433 21.707C5.68366 22.0977 6.31258 22.0977 6.70191 21.707L8.52311 19.8792L9.69675 18.7013C9.75566 18.6422 9.81027 18.5745 9.85497 18.4981C9.87845 18.458 9.89919 18.4155 9.91637 18.3707C9.93165 18.3339 9.94513 18.2969 9.95655 18.2596C9.98431 18.1689 9.99996 18.0767 10 17.9824C10 17.9821 10 17.9819 10 17.9817C9.99997 17.9007 9.98843 17.8182 9.96318 17.7338C9.9509 17.6927 9.93539 17.6512 9.91637 17.6093C9.89945 17.5719 9.8786 17.5358 9.85617 17.5019C9.79605 17.4111 9.72454 17.3366 9.68677 17.2987L8 15.6002C7.32385 14.9194 6.70191 14.293 6.70191 14.293C6.50772 14.0982 6.25393 14.0005 6 14C5.74481 13.9995 5.48947 14.0972 5.29433 14.293C5.25358 14.334 5.21709 14.3775 5.18487 14.4231C4.95931 14.7424 4.94279 15.1638 5.13531 15.4981C5.17803 15.5723 5.23103 15.6422 5.29433 15.7057L6 16.4139L6.58211 16.9981H6H4ZM10 15.4854V7C10 6.44772 9.55228 6 9 6C8.44772 6 8 6.44772 8 7V13.4715L10 15.4854ZM17.9615 4.72529C17.8098 4.19426 17.2563 3.88677 16.7253 4.03849C16.1943 4.19021 15.8868 4.7437 16.0385 5.27473L20.0385 19.2747C20.1902 19.8058 20.7437 20.1133 21.2747 19.9615C21.8058 19.8098 22.1133 19.2563 21.9615 18.7253L17.9615 4.72529ZM14 5C14 4.44772 13.5523 4 13 4C12.4477 4 12 4.44772 12 5V19C12 19.5523 12.4477 20 13 20C13.5523 20 14 19.5523 14 19V5Z"
      fill="currentcolor"
    />
  </svg>
);
