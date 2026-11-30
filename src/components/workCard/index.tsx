import React from "react";

export const WorkCardWrapper = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return <div className="col-md-6">{children}</div>;
};

export const WorkCard = ({
  link,
  cardImg,
  title,
  subTitle,
}: {
  link: string;
  cardImg: string;
  title: string;
  subTitle: string;
}) => {
  return (
    <div className="work__card">
      <a href={link}>
        <div className="work__image__container">
          <div className="work__image">
            <div style={{ backgroundImage: `url(${cardImg})` }}></div>
          </div>
        </div>
        <div className="work__label">
          <h3 className="label">
            {/* The arrow hangs off the title's end, so the title stays centred when it shows. */}
            <span className="label__text">
              {title}
              {/* Two strokes, so the shaft can draw on and the head arrive after it. */}
              <svg
                className="label__arrow"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                // Thin, to match the title's light italic serif.
                strokeWidth={1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {/* Optical fixes, so the head doesn't read heavier than the shaft: the shaft stops
                    short of the tip (no doubled stroke where they meet), and the head's diagonals,
                    which antialias darker than a horizontal line, are drawn a touch thinner. */}
                <path className="label__arrow-shaft" d="M2 8h10.4" pathLength={1} />
                <path className="label__arrow-head" d="M9.2 4.2l3.8 3.8-3.8 3.8" strokeWidth={0.9} />
              </svg>
            </span>
          </h3>
          <p className="sub__label">{subTitle}</p>
        </div>
      </a>
    </div>
  );
};
