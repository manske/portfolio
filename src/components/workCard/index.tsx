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
          <h3 className="label">{title}</h3>
          <p className="sub__label">{subTitle}</p>
        </div>
      </a>
    </div>
  );
};
