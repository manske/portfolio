export const MainTemplate = function MainTemplate(props: {
  children?: React.ReactNode;
  pageName?: string;
}): JSX.Element {
  return <div id={props.pageName}>{props.children}</div>;
};
