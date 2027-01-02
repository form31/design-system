// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

const words = {
  needs: "Needs you",
  running: "Running",
  queued: "Queued",
  passed: "Passed",
  failed: "Failed",
  cancelled: "Cancelled",
};

export type StatusName = keyof typeof words;

/** The mark of a status. It is hidden from screen readers, so words go with it. */
export function Sign({ of, className = "" }: { of: StatusName | "down" | "up"; className?: string }) {
  return <span className={`${className} form31-sign form31-sign-${of}`.trim()} aria-hidden="true" />;
}

export function StatusWord({ is }: { is: StatusName }) {
  return <strong className={`form31-status-${is}`}>{words[is]}</strong>;
}

/** A status with its mark. `children` replaces the word, such as "Live". */
export function Status({ is, children = words[is] }: { is: StatusName; children?: string }) {
  return (
    <strong className={`form31-status-${is}`}>
      <Sign of={is} /> {children}
    </strong>
  );
}
