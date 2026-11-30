import React from "react";

export type CreditGroup = {
  label: string;
  people: { name: string; role?: string }[];
};

/** Sidebar of project credits (team, agency, etc.) beside a case study's intro. */
export const Credits = ({ groups }: { groups: CreditGroup[] }) => {
  return (
    <dl className="credits">
      {groups.map((group) => (
        <div className="credits__group" key={group.label}>
          <dt>{group.label}</dt>
          {group.people.map((person) => (
            <dd key={person.name}>
              {person.name}
              {person.role && <span className="credits__role">{person.role}</span>}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
};
