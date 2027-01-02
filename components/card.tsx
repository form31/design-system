// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { ReactNode } from "react";

export interface CardProps {
  /**
   * `next` is the one card that needs the person next: it is yellow. `waiting`
   * also waits for the person. `done` is one plain sheet, after they acted.
   */
  is: "next" | "waiting" | "done";
  title: string;
  /** What kind of decision it is, and how long it has waited. */
  note?: string;
  /** One or two sentences. */
  children?: ReactNode;
  /** The card's buttons. Only the card that is next has a primary one. */
  actions?: ReactNode;
  /** The level of the title among the headings of the page. */
  level?: 2 | 3;
}

export const cardClasses = {
  next: "form31-card form31-card-waiting form31-canary",
  waiting: "form31-card form31-card-waiting form31-sheet",
  done: "form31-card form31-sheet",
};

export function Card({ is, title, note, children, actions, level = 3 }: CardProps) {
  const Title = `h${level}` as const;
  return (
    <article className={cardClasses[is]}>
      {note && <p className="form31-small">{note}</p>}
      <Title className="form31-card-title">{title}</Title>
      {children}
      {actions && <div className="form31-actions">{actions}</div>}
    </article>
  );
}
