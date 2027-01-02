// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { ReactNode } from "react";
import { Link } from "react-aria-components";
import { Sign } from "./status";

export interface TimelineEvent {
  at: string;
  /** What happened, as a short sentence. */
  what: string;
  /** One line that says why, for what was sent back or failed. */
  why?: ReactNode;
  link?: { text: string; href: string };
  by: string;
  /** A person did it, and not an agent or a program. */
  person?: boolean;
  cost?: string;
  is?: "running" | "failed";
  /** The event type. Give it only when the person asked for every event. */
  type?: string;
}

export interface TimelineGroup {
  /** The step, such as "Code, second try". */
  name: string;
  /** The time spent in it. */
  note: string;
  events: readonly TimelineEvent[];
}

export interface TimelineProps {
  /** What the list is, for a screen reader. */
  label: string;
  /** Oldest first. A step that the work went back to is a group of its own. */
  groups: readonly TimelineGroup[];
}

const meaning = { running: "Running:", failed: "Failed:" };

// The roles are written out for the reason given in timetable.tsx.
export function Timeline({ label, groups }: TimelineProps) {
  return (
    <div className="form31-timeline">
      <table role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {["Time", "Step", "By", "Cost"].map((name) => <th key={name} role="columnheader" scope="col">{name}</th>)}
          </tr>
        </thead>
        {groups.map((group, i) => (
          <tbody key={i} role="rowgroup">
            <tr role="row" className="form31-group">
              <th role="columnheader" scope="rowgroup" colSpan={4}>{group.name} <span className="form31-note">{group.note}</span></th>
            </tr>
            {group.events.map((event, j) => <Event key={j} {...event} />)}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Event({ at, what, why, link, by, person, cost, is, type }: TimelineEvent) {
  const classes = [is && `form31-at-${is}`, person && "form31-by-person"].filter(Boolean).join(" ");
  return (
    <tr role="row" {...(classes && { className: classes })}>
      <td role="cell">{at}</td>
      <td role="cell">
        <span className="form31-event">
          {is && <><Sign of={is} /> <span className="form31-hidden">{meaning[is]}</span> </>}
          {what}
        </span>
        {why && <span className="form31-note">{why}</span>}
        {type && <span className="form31-note">{type}</span>}
        {link && <Link className="form31-small" href={link.href}>{link.text}</Link>}
      </td>
      <td role="cell" className="form31-note">{by}</td>
      <td role="cell">{cost}</td>
    </tr>
  );
}
