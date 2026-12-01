/** `width` and `height` are the video's own size: they let the browser reserve its box before it loads. */
export const Video = function Video(props: {
  name: string;
  width: number;
  height: number;
}): JSX.Element {
  return (
    <video
      width={props.width}
      height={props.height}
      style={{ height: "auto" }}
      autoPlay={true}
      muted={true}
      loop={true}
      playsInline={true}
    >
      <source
        src={
          "https://s3.us-east-2.amazonaws.com/port-echo-manske/" +
          props.name +
          ".mp4"
        }
        type="video/mp4"
      />
      <source
        src={
          "https://s3.us-east-2.amazonaws.com/port-echo-manske/" +
          props.name +
          ".webm"
        }
        type="video/webm"
      />
    </video>
  );
};
