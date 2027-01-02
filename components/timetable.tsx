// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { ReactNode } from "react";
import { Link } from "react-aria-components";
import { Sign, StatusWord, type StatusName } from "./status";

/** When a step started, or, for one that failed or was cancelled, when that was. */
export interface StepTime {
  at: string;
  is?: "running" | "failed" | "cancelled";
}

type Five<T> = readonly [T, T, T, T, T];

export interface TimetableRow {
  name: string;
  href: string;
  status: StatusName;
  /** What the status means now, and what was spent. */
  note: ReactNode;
  /** One for each step; null for a step that has not started. */
  times: Five<StepTime | null>;
}

export interface TimetableGroup {
  name: string;
  rows: readonly TimetableRow[];
}

export interface TimetableProps {
  /** What the list is, for a screen reader. */
  label: string;
  steps: Five<string>;
  groups: readonly TimetableGroup[];
}

const meaning = { running: "Running since", failed: "Failed at", cancelled: "Cancelled at" };

// The roles are written out because a browser may drop them from a table that
// is laid out as a grid.
export function Timetable({ label, steps, groups }: TimetableProps) {
  return (
    <div className="form31-timetable">
      <table role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col" className="form31-timetable-what">Time each step started</th>
            {steps.map((step) => <th key={step} role="columnheader" scope="col">{step}</th>)}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.name} role="rowgroup">
            <tr role="row" className="form31-group">
              <th role="columnheader" scope="rowgroup" colSpan={6}>{group.name}</th>
            </tr>
            {group.rows.map((row) => (
              <tr key={row.href + row.name} role="row">
                <th role="rowheader" scope="row">
                  <Link className="" href={row.href}>{row.name}</Link>
                  <span className="form31-note"><StatusWord is={row.status} /> {row.note}</span>
                </th>
                {row.times.map((time, i) => <Step key={steps[i]} time={time} />)}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Step({ time }: { time: StepTime | null }) {
  if (!time) {
    return (
      <td role="cell" className="form31-muted">
        <span aria-hidden="true">···</span>
        <span className="form31-hidden">Not started</span>
      </td>
    );
  }
  if (!time.is) return <td role="cell">{time.at}</td>;
  return (
    <td role="cell" className={`form31-at-${time.is}`}>
      <Sign of={time.is} className="form31-mark" />
      <span className="form31-hidden">{meaning[time.is]}</span> {time.at}
    </td>
  );
}
