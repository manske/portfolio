export const Video = function Video(props: { name: string }): JSX.Element {
  return (
    <video autoPlay={true} muted={true} loop={true} playsInline={true}>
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
