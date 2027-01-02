// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Checkbox, Input, Label, SearchField } from "react-aria-components";
import { Button } from "./button";
import { Status } from "./status";

/** What arrived from the runner at one time, with its values already masked. */
export interface LogBatch {
  /** The number of its first line in the whole log. */
  firstLine: number;
  lines: readonly string[];
}

export interface LogProps {
  /** In order. Earlier batches can be added in front later. */
  batches: readonly LogBatch[];
  /** The run is still writing. The page then follows the end of the log. */
  live?: boolean;
}

// A match, by its line's number and its place among the matches of that line,
// which stay the same when lines are added before or after it.
interface Match {
  line: number;
  nth: number;
}

export function Log({ batches, live = false }: LogProps) {
  const [query, setQuery] = useState("");
  const [current, setCurrent] = useState<Match | null>(null);
  const [wrap, setWrap] = useState(true);
  const text = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLParagraphElement>(null);

  useFollow(end, live, batches);

  const matches = useMemo(() => {
    const pattern = patternOf(query);
    if (!pattern) return [];
    return batches.flatMap(({ firstLine, lines }) =>
      lines.flatMap((line, i) => Array.from(line.matchAll(pattern), (_, nth): Match => ({ line: firstLine + i, nth }))),
    );
  }, [batches, query]);
  const at = current ? matches.findIndex((match) => match.line === current.line && match.nth === current.nth) : -1;

  useEffect(() => {
    if (current) text.current?.querySelector('mark[aria-current="true"]')?.scrollIntoView({ block: "center", inline: "nearest" });
  }, [current]);

  // From no current match, Next goes to the first and Previous to the last.
  const step = (by: 1 | -1) => {
    const next = at < 0 ? (by > 0 ? 0 : matches.length - 1) : (at + by + matches.length) % matches.length;
    const match = matches[next];
    if (match) setCurrent({ ...match });
  };
  const search = (words: string) => {
    setQuery(words);
    setCurrent(null);
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    step(event.shiftKey ? -1 : 1);
  };

  const count = batches.reduce((sum, batch) => sum + batch.lines.length, 0);
  return (
    <>
      <div className="form31-log-tools">
        <div className="form31-search" role="search">
          <SearchField className="form31-search-field" value={query} onChange={search}>
            <Label>Search</Label>
            <Input className="form31-field" onKeyDown={keys} />
          </SearchField>
          <span role="status">{found(query, at, matches.length)}</span>
          <Button isDisabled={matches.length === 0} onPress={() => step(-1)}>Previous</Button>
          <Button isDisabled={matches.length === 0} onPress={() => step(1)}>Next</Button>
        </div>
        <Checkbox className="form31-check" isSelected={wrap} onChange={setWrap}>
          <span className="form31-check-box" aria-hidden="true" /> Wrap long lines
        </Checkbox>
      </div>
      <section className="form31-log" aria-label="Log">
        <div ref={text} className={`form31-log-text form31-output${wrap ? "" : " form31-log-unwrapped"}`} tabIndex={0}>
          {batches.map((batch) => (
            <Batch key={batch.firstLine} batch={batch} query={query} current={isIn(batch, current) ? current : null} />
          ))}
        </div>
        <p ref={end} className="form31-log-end">
          {live ? <span><Status is="running">Live</Status> New lines appear here as they are written.</span>
          : <span>The end of the log, {count === 1 ? "1 line" : `${count} lines`}</span>}
        </p>
      </section>
    </>
  );
}

// Keeps the end of a running log in view. Scrolling away from the end stops
// that, and scrolling back to it starts it again.
function useFollow(end: { current: HTMLElement | null }, live: boolean, batches: readonly LogBatch[]) {
  const following = useRef(true);
  useEffect(() => {
    if (!live) return;
    const scrolled = () => {
      if (end.current) following.current = end.current.getBoundingClientRect().bottom <= innerHeight + 8;
    };
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    return () => removeEventListener("scroll", scrolled, { capture: true });
  }, [end, live]);
  useLayoutEffect(() => {
    if (live && following.current) end.current?.scrollIntoView({ block: "end" });
  }, [end, live, batches]);
}

const Batch = memo(function Batch({ batch, query, current }: { batch: LogBatch; query: string; current: Match | null }) {
  return (
    <div className="form31-log-batch">
      {batch.lines.map((line, i) => {
        const number = batch.firstLine + i;
        return (
          <div key={number} className="form31-log-line" data-line={number}>
            <span>{marked(line, query, current?.line === number ? current.nth : -1)}</span>
          </div>
        );
      })}
    </div>
  );
});

function marked(line: string, query: string, current: number): ReactNode {
  const pattern = patternOf(query);
  if (!pattern) return line;
  const parts: ReactNode[] = [];
  let from = 0;
  let nth = 0;
  for (const match of line.matchAll(pattern)) {
    parts.push(line.slice(from, match.index));
    parts.push(<mark key={nth} aria-current={nth === current ? "true" : undefined}>{match[0]}</mark>);
    from = match.index + match[0].length;
    nth++;
  }
  parts.push(line.slice(from));
  return parts;
}

// The words as they are written, in any case.
function patternOf(query: string) {
  return query ? new RegExp(query.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"), "gi") : null;
}

function isIn(batch: LogBatch, match: Match | null) {
  return match !== null && match.line >= batch.firstLine && match.line < batch.firstLine + batch.lines.length;
}

function found(query: string, at: number, count: number) {
  if (!query) return "";
  if (count === 0) return "No matches";
  if (at >= 0) return `${at + 1} of ${count}`;
  return count === 1 ? "1 match" : `${count} matches`;
}
