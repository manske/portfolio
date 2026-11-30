// Copies of the LatchBio console icons the Plots replicas use (console src/components/icons/*).
// Generated from the console source with the barrel import inlined (the barrel pulls in every
// icon). Do not edit; regenerate from the console instead.
import classNames from "classnames";
const classnames = classNames;
import * as React from "react";

const latchIconClassName = classNames("icon", "lucide");

// --- gpu ---
export const Gpu = function Gpu(props: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={classNames(props.className, latchIconClassName)}
      style={props.style}
    >
      <path
        d="M5 16C6.1 16 7 15.1 7 14V12C7 11.4 6.6 11 6 11H5C4.4 11 4 11.4 4 12C4 12.6 4.4 13 5 13V14H3V10H6C6.6 10 7 9.6 7 9C7 8.4 6.6 8 6 8H3C1.9 8 1 8.9 1 10V14C1 15.1 1.9 16 3 16H5Z"
        fill="currentcolor"
      />
      <path
        d="M22 8C21.4 8 21 8.4 21 9V14H19V9C19 8.4 18.6 8 18 8C17.4 8 17 8.4 17 9V14C17 15.1 17.9 16 19 16H21C22.1 16 23 15.1 23 14V9C23 8.4 22.6 8 22 8Z"
        fill="currentcolor"
      />
      <path
        d="M10 8C9.4 8 9 8.4 9 9V15C9 15.6 9.4 16 10 16C10.6 16 11 15.6 11 15V13.5H13C14.1 13.5 15 12.6 15 11.5V10C15 8.9 14.1 8 13 8H10ZM13 11.5H11V10H13V11.5Z"
        fill="currentcolor"
      />
      <path
        d="M4 6C4.6 6 5 5.6 5 5H19C19 5.6 19.4 6 20 6C20.6 6 21 5.6 21 5V4.5C21 3.7 20.3 3 19.5 3H18V2C18 1.4 17.6 1 17 1C16.4 1 16 1.4 16 2V3H13V2C13 1.4 12.6 1 12 1C11.4 1 11 1.4 11 2V3H8V2C8 1.4 7.6 1 7 1C6.4 1 6 1.4 6 2V3H4.5C3.7 3 3 3.7 3 4.5V5C3 5.6 3.4 6 4 6Z"
        fill="currentcolor"
      />
      <path
        d="M20 18C19.4 18 19 18.4 19 19H5C5 18.4 4.6 18 4 18C3.4 18 3 18.4 3 19V19.5C3 20.3 3.7 21 4.5 21H6V22C6 22.6 6.4 23 7 23C7.6 23 8 22.6 8 22V21H11V22C11 22.6 11.4 23 12 23C12.6 23 13 22.6 13 22V21H16V22C16 22.6 16.4 23 17 23C17.6 23 18 22.6 18 22V21H19.5C20.3 21 21 20.3 21 19.5V19C21 18.4 20.6 18 20 18Z"
        fill="currentcolor"
      />
    </svg>
  );
};

// --- wigFile ---
export const WigFile = ({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) => {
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
        d="M6 3C6 2.44772 6.44772 2 7 2H8C8.55228 2 9 2.44772 9 3V11C9 11.5523 8.55228 12 8 12H7C6.44772 12 6 11.5523 6 11V3ZM2 10C2 9.44772 2.44772 9 3 9H4C4.55228 9 5 9.44772 5 10V11C5 11.5523 4.55228 12 4 12H3C2.44772 12 2 11.5523 2 11V10ZM11 6C10.4477 6 10 6.44772 10 7V11C10 11.5523 10.4477 12 11 12H12C12.5523 12 13 11.5523 13 11V7C13 6.44772 12.5523 6 12 6H11ZM14 10C14 9.44772 14.4477 9 15 9H16C16.5523 9 17 9.44772 17 10V11C17 11.5523 16.5523 12 16 12H15C14.4477 12 14 11.5523 14 11V10ZM19 9C18.4477 9 18 9.44772 18 10V11C18 11.5523 18.4477 12 19 12H20C20.5523 12 21 11.5523 21 11V10C21 9.44772 20.5523 9 20 9H19Z"
        fill="currentcolor"
      />
      <rect x="2" y="14" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="6" y="14" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="6" y="17" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="18" y="14" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="10" y="17" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="6" y="20" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="10" y="14" width="3" height="2" rx="1" fill="currentcolor" />
      <rect x="14" y="14" width="3" height="2" rx="1" fill="currentcolor" />
    </svg>
  );
};

// --- cluster ---
export const Cluster = function Cluster(props: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      className={classnames(latchIconClassName, props.className)}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={props.style}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 7c0 1.1.9 2 2 2s2-.9 2-2-.9-2-2-2-2 .9-2 2zm2-4c-2.2 0-4 1.8-4 4s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4zm-8 9.5c0 .8.7 1.5 1.5 1.5S9 13.3 9 12.5 8.3 11 7.5 11 6 11.7 6 12.5zM7.5 9C5.6 9 4 10.6 4 12.5S5.6 16 7.5 16s3.5-1.6 3.5-3.5S9.4 9 7.5 9zm8 10c-1.4 0-2.5-1.1-2.5-2.5s1.1-2.5 2.5-2.5 2.5 1.1 2.5 2.5-1.1 2.5-2.5 2.5zM11 16.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5-2 4.5-4.5 4.5-4.5-2-4.5-4.5z"
        fill="currentcolor"
      />
    </svg>
  );
};

// --- differentialExpression ---
export const DifferentialExpression = function DifferentialExpression(props: {
  className?: string;
  style?: React.CSSProperties;
}) {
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
        d="M23 12.5c0 4.1-3.4 7.5-7.5 7.5S8 16.6 8 12.5 11.4 5 15.5 5 23 8.4 23 12.5zM15.5 18c3 0 5.5-2.5 5.5-5.5S18.5 7 15.5 7 10 9.5 10 12.5s2.5 5.5 5.5 5.5zM8.5 20zm0 0h.1c.5 0 1-.5 1-1 0-.6-.5-1-1.1-1-.6 0-1.1.4-1.1 1 0 .5.5 1 1 1h.1m-2.3-1.3c-.3.4-.9.6-1.4.3h-.1c-.5-.3-.7-1-.4-1.4.3-.5.9-.6 1.4-.4l.1.1c.5.3.6.9.4 1.4zm-2.8-2c-.4.3-1.1.1-1.4-.4v-.1c-.3-.5-.1-1.1.3-1.4.5-.2 1.1-.1 1.4.4l.1.1c.2.5.1 1.1-.4 1.4zM2 13.6c-.5 0-1-.5-1-1v-.2c0-.5.5-1 1-1 .6 0 1 .5 1 1.1 0 .6-.4 1.1-1 1.1zm.3-3.4c-.4-.3-.6-.9-.3-1.4v-.1c.3-.5 1-.7 1.4-.4.5.3.6.9.4 1.4l-.1.1c-.3.5-.9.6-1.4.4zm2-2.8C4 7 4.2 6.3 4.7 6h.1c.5-.3 1.1-.1 1.4.3.2.5.1 1.1-.4 1.4l-.1.1c-.5.2-1.1.1-1.4-.4zM9.6 6c0 .6-.5 1-1.1 1-.6 0-1.1-.4-1.1-1 0-.5.5-1 1-1h.2c.5 0 1 .5 1 1z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15.4 15.4c-.6 1.4-1.6 2.6-2.9 3.4l-1-1.7c.9-.6 1.6-1.5 2.1-2.5.2-.6.4-1.4.4-2.1 0-.8-.2-1.5-.4-2.1-.5-1.1-1.2-2-2.1-2.6l1-1.6c1.3.8 2.3 2 2.9 3.4.4.9.6 1.9.6 2.9s-.2 2-.6 2.9z"
        fill="currentColor"
      />
    </svg>
  );
};

// --- layoutTemplate ---
export const LayoutTemplate = (props: {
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
        d="M8 4H5C4.44771 4 4 4.44772 4 5V19C4 19.5523 4.44772 20 5 20H8C8.55229 20 9 19.5523 9 19V5C9 4.44772 8.55228 4 8 4ZM5 2C3.34315 2 2 3.34315 2 5V19C2 20.6569 3.34315 22 5 22H8C9.65685 22 11 20.6569 11 19V5C11 3.34315 9.65685 2 8 2H5ZM19 15H16C15.4477 15 15 15.4477 15 16V19C15 19.5523 15.4477 20 16 20H19C19.5523 20 20 19.5523 20 19V16C20 15.4477 19.5523 15 19 15ZM16 13C14.3431 13 13 14.3431 13 16V19C13 20.6569 14.3431 22 16 22H19C20.6569 22 22 20.6569 22 19V16C22 14.3431 20.6569 13 19 13H16ZM17 3C17 2.44772 16.5523 2 16 2C14.3431 2 13 3.34315 13 5C13 5.55228 13.4477 6 14 6C14.5523 6 15 5.55228 15 5C15 4.44772 15.4477 4 16 4C16.5523 4 17 3.55228 17 3ZM13 8C13 7.44772 13.4477 7 14 7C14.5523 7 15 7.44772 15 8C15 8.55228 15.4477 9 16 9C16.5523 9 17 9.44772 17 10C17 10.5523 16.5523 11 16 11C14.3431 11 13 9.65685 13 8ZM18 10C18 10.5523 18.4477 11 19 11C20.6569 11 22 9.65685 22 8C22 7.44772 21.5523 7 21 7C20.4477 7 20 7.44772 20 8C20 8.55228 19.5523 9 19 9C18.4477 9 18 9.44772 18 10ZM21 6C21.5523 6 22 5.55228 22 5C22 3.34315 20.6569 2 19 2C18.4477 2 18 2.44772 18 3C18 3.55228 18.4477 4 19 4C19.5523 4 20 4.44772 20 5C20 5.55228 20.4477 6 21 6Z"
        fill="currentcolor"
      />
    </svg>
  );
};

// --- latchGpt ---
export const LatchGpt = ({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) => {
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
        d="M19.7739 12.9522C21.5556 12.9522 23 11.5078 23 9.72608C23 7.93744 21.5368 6.5 19.762 6.5C17.9741 6.5 16.5 7.94815 16.5 9.75L16.5 10.9522L13.0482 10.9522L13.0482 4.52412C13.0482 2.57781 11.4704 0.999999 9.52412 0.999999C7.5778 0.999999 6 2.5778 6 4.52412L6 10.9522L4.52393 10.9522C2.57154 10.9522 1 12.5481 1 14.4881C1 16.4149 2.56083 18 4.5 18C6.433 18 8 16.433 8 14.5L8 12.9522L11.0482 12.9522L11.0482 19.2741C11.0482 21.3319 12.7164 23 14.7741 23C16.8319 23 18.5 21.3319 18.5 19.2741L18.5 12.9522L19.7739 12.9522ZM18.5 10.9522L18.5 9.75C18.5 9.06657 19.0647 8.5 19.762 8.5C20.4461 8.5 21 9.05586 21 9.72608C21 10.4032 20.4511 10.9522 19.7739 10.9522L18.5 10.9522ZM16.5 12.9522L16.5 19.2741C16.5 20.2273 15.7273 21 14.7741 21C13.8209 21 13.0482 20.2273 13.0482 19.2741L13.0482 12.9522L16.5 12.9522ZM11.0482 10.9522L8 10.9522L8 4.52412C8 3.68237 8.68237 3 9.52412 3C10.3659 3 11.0482 3.68237 11.0482 4.52412L11.0482 10.9522ZM6 12.9522L6 14.5C6 15.3284 5.32843 16 4.5 16C3.67774 16 3 15.3227 3 14.4881C3 13.6403 3.68846 12.9522 4.52393 12.9522L6 12.9522Z"
        fill="currentcolor"
      />
    </svg>
  );
};

const lightbulb = "data:image/webp;base64,UklGRgwFAABXRUJQVlA4WAoAAAAQAAAARwAARwAAQUxQSMECAAARkIRsm5JdPwyCIIggiCCIIIggyMCAcLq7c9Vn2d2dy+7uWnZ3d3d3d9fHgN+M47x/nbOLCEeSJMVNsozxyDqZgTeU/C80q1W/sZMmje1ZUytV8dS7NKOdnRiW2qetVNi21i8N2miaq63xwNlnac72oROw6C7N3QpjISH/KZVpPSH/ZGeplA8EgcVpVLJdgYJiKt3aIYgPCKGN8o4qCEEMTAFaFRDKJAgzVITkqZcg3FQVeYpVgFDQ5SlqfQrS6quKNK0jjE6aNFXrBqOrrkrT28BoY0jTDAKjiqHJc95A+GCb0nTT2QVhq2Pq0ix3IIR+EEyXACzfENcyAKZgobzFgWvpEJpJ78hCYxCm40cbZa2JfICvNdP2I/JBzouGRQD/W9sL8Ww5s3Ho2YY01UgTcc2nMh7VjNMMACaBh8kYRIoZgPrALOPkeH57k5hZS1NU3UoDaVPIrVkxWrp8/URcIJvy2kBwGk1NBTgXNCbghh/y+dYMc1H+nMoI2/PZRbg8xMGpcC8Znc/EYjTZCBSCqGM+HeOAjxCdDQ3zaRiykQXwk+JmIvmQwLMM9i2A4VAem0R5qJckT8We1gk9OzOCvaSZsD9szEU4xbTth3ixyFwcek7WW+AeDgf9Ehe8wE3XbIR72HL8U1RkIbMVRRGgSqSJheInqxUrAywm4ZGz4prnWswaFFPXjwqddcysNeQW2CAcn9uxBQ8Uk7gptDyjNAA/aE8VT634DPiDu4T9bqkRJ86XGuH94kUdy1BLgyW20SutyV0oMs3lJvgNQA5lO1XFKw2I2UhVtmZfBEKXW4BvJNePko28FUkcZC3AK02Ek4dcjUm46w2Cx97kkh6fmatouwRnKoVKE5Fk4AtKXwyqwl0ElEygh14aqlSrUq1aFTZmZ2DPmDTghBvMRUAE8PS0HC+IYozjKPQcbpT1VgIAVlA4ICQCAACwDgCdASpIAEgAPmk0mk0npySmLNTdUFANAANNUQizbqEbjDAdEB1pPoAfs71nH7MekMTRKBjMYyUmEKVfSU2a6O6cQJQL+fycNv+0HRr5WLW7fmtyuDpPp0/GVlipH4T+pyoPtpDjqZOSc6CKsY+KEOt7GK8dqvNoQ6VynwAA/vO6//8tD//lh///ykZX/vmJvfe1G4E/i7cokp/dNiYGfgn/pExL/q0Pfk9tf5UNbUAzXj3xKi9A3ph8t2zJVSsLWB2LgQdHrjg0PNif1nq54iorH1s+7vFdSBun/3ZD/tolvEsl513wdYKXX7ugG4CFCqueNwWwTviHS7Lfl4N5gPzXYouEIcwk3NpcGq/bpT9sm7r2bB2JcMpwH8E1niTv2N1fmpIZ0YcLxeilUP4cl9oXepZRAXukkW57EXd65m3L2+l6TWayatxINnALbvYZf++qydBDEmSecpZ5s53r/zeFaQJpduEyTlTwopEVLvRb6QnjQTMpQudAWySfhJTRcRrtg++TH26ChRiMMDJkG4wlH/9MfvFm5Sb0JVM/TwQiIiWBk8xRYMox37HGtnvHV5uSiEyoRc0b9fZDfEvaiNSP3Wjj/27Xc45EFPZuhhuMjrjOBQ8k3QKX+x8Zs344VaFc1sXv1S2wOCknZyn3gr4kqXJ8J767RP9r58YoA2ZneW8VlSPDW3eKqBODtseasVr/n47PbN/LYI8VgXlWn2IAAA==";
// --- lightBulb ---
export const LightBulb = (props: {
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
  hexColor?: string;
}) => {
  return (
    <div
      className={classNames(props.className, latchIconClassName)}
      style={props.style}
    >
      <img src={lightbulb} alt={props.alt} />
      {props.hexColor != null && (
        <div
          style={{
            width: "100%",
            height: "100%",
            mixBlendMode: "hue",
            backgroundColor: props.hexColor,
            maskImage: `url(${lightbulb})`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
            WebkitMaskImage: `url(${lightbulb})`,
            WebkitMaskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />
      )}
    </div>
  );
};

// --- plotsIconsLarge/plotNotebookBadge ---
export const PlotNotebookBadge = ({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) => {
  return (
    <svg
      width="49"
      height="49"
      viewBox="0 0 49 49"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={classNames(latchIconClassName, className)}
      style={style}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5.5 4c-.3 0-.5.2-.5.5v39c0 .3.2.5.5.5h39c.3 0 .5-.2.5-.5s-.2-.5-.5-.5H36v-9h8.5c.3 0 .5-.2.5-.5s-.2-.5-.5-.5H36v-9h8.5c.3 0 .5-.2.5-.5s-.2-.5-.5-.5H36v-9h8.5c.3 0 .5-.2.5-.5s-.2-.5-.5-.5H36V4.5c0-.3-.2-.5-.5-.5s-.5.2-.5.5V13h-9V4.5c0-.3-.2-.5-.5-.5s-.5.2-.5.5V13h-9V4.5c0-.3-.2-.5-.5-.5s-.5.2-.5.5V13H6V4.5c0-.3-.2-.5-.5-.5zM6 14v9h9v-9H6zm10 0v9h9v-9h-9zm10 0v9h9v-9h-9zM6 33v-9h9v9H6zm10 0v-9h9v9h-9zm10 0v-9h9v9h-9zM6 34v9h9v-9H6zm10 0v9h9v-9h-9zm10 0v9h9v-9h-9z"
        fill="#000"
        fillOpacity=".12"
      />
      <rect
        x="4"
        y="27"
        width="7"
        height="18"
        rx="2"
        fill="#fff"
        opacity=".92"
        filter="url(#filter0_ddd_2605_5093)"
      />
      <path
        d="M14 15c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v28c0 1.1-.9 2-2 2h-3c-1.1 0-2-.9-2-2V15z"
        fill="#fff"
        opacity=".92"
        filter="url(#filter1_ddd_2605_5093)"
      />
      <path
        d="M24 24c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v19c0 1.1-.9 2-2 2h-3c-1.1 0-2-.9-2-2V24z"
        fill="#fff"
        opacity=".92"
        filter="url(#filter2_ddd_2605_5093)"
      />
      <path
        d="M34 32c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2h-3c-1.1 0-2-.9-2-2V32z"
        fill="#fff"
        opacity=".92"
        filter="url(#filter3_ddd_2605_5093)"
      />
      <defs>
        <filter
          id="filter0_ddd_2605_5093"
          x="1.7"
          y="27"
          width="11.667"
          height="25"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
          <feBlend
            in2="BackgroundImageFix"
            result="effect1_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0" />
          <feBlend
            in2="effect1_dropShadow_2605_5093"
            result="effect2_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="4.7" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.02 0" />
          <feBlend
            in2="effect2_dropShadow_2605_5093"
            result="effect3_dropShadow_2605_5093"
          />
          <feBlend
            in="SourceGraphic"
            in2="effect3_dropShadow_2605_5093"
            result="shape"
          />
        </filter>
        <filter
          id="filter1_ddd_2605_5093"
          x="11.7"
          y="13"
          width="11.667"
          height="39"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
          <feBlend
            in2="BackgroundImageFix"
            result="effect1_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0" />
          <feBlend
            in2="effect1_dropShadow_2605_5093"
            result="effect2_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="4.7" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.02 0" />
          <feBlend
            in2="effect2_dropShadow_2605_5093"
            result="effect3_dropShadow_2605_5093"
          />
          <feBlend
            in="SourceGraphic"
            in2="effect3_dropShadow_2605_5093"
            result="shape"
          />
        </filter>
        <filter
          id="filter2_ddd_2605_5093"
          x="21.7"
          y="22"
          width="11.667"
          height="30"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
          <feBlend
            in2="BackgroundImageFix"
            result="effect1_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0" />
          <feBlend
            in2="effect1_dropShadow_2605_5093"
            result="effect2_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="4.7" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.02 0" />
          <feBlend
            in2="effect2_dropShadow_2605_5093"
            result="effect3_dropShadow_2605_5093"
          />
          <feBlend
            in="SourceGraphic"
            in2="effect3_dropShadow_2605_5093"
            result="shape"
          />
        </filter>
        <filter
          id="filter3_ddd_2605_5093"
          x="31.7"
          y="30"
          width="11.667"
          height="22"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0" />
          <feBlend
            in2="BackgroundImageFix"
            result="effect1_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="2.3" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.06 0" />
          <feBlend
            in2="effect1_dropShadow_2605_5093"
            result="effect2_dropShadow_2605_5093"
          />
          <feColorMatrix
            in="SourceAlpha"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
            result="hardAlpha"
          />
          <feOffset dy="4.7" />
          <feGaussianBlur stdDeviation="1.167" />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.02 0" />
          <feBlend
            in2="effect2_dropShadow_2605_5093"
            result="effect3_dropShadow_2605_5093"
          />
          <feBlend
            in="SourceGraphic"
            in2="effect3_dropShadow_2605_5093"
            result="shape"
          />
        </filter>
      </defs>
    </svg>
  );
};
