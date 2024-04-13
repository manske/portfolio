import classnames from "classnames";

export const ChunkyIndent = ({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={classnames(
        "container container-mw-xl chunky__block",
        className
      )}
    >
      <div className="row">
        <div className="col col-lg-10 offset-lg-1">{children}</div>
      </div>
    </div>
  );
};

export const Chunky = ({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={classnames(
        "container container-mw-xl chunky__block",
        className
      )}
    >
      {children}
    </div>
  );
};
