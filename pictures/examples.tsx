// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
import { Button, Log, Status, Table, Timeline, Timetable, TopBar, type LogBatch, type TableSort } from "../components/index";

// The examples of the reference site, made with the React components. Each has
// to look like the approved picture of the plain HTML.

const waiting = null;

const examples: Record<string, () => ReactNode> = {
  status: () => (
    <ul className="words">
      <li><Status is="needs" /></li>
      <li><Status is="running" /></li>
      <li><Status is="queued" /></li>
      <li><Status is="passed" /></li>
      <li><Status is="failed" /></li>
      <li><Status is="cancelled" /></li>
    </ul>
  ),
  timetable: () => (
    <Timetable
      label="Work"
      steps={["Plan", "Code", "Review", "Checks", "Merge"]}
      groups={[
        {
          name: "Running",
          rows: [
            {
              name: "Remove the old export job",
              href: "#change",
              status: "running",
              note: "Merging. $4.05 spent",
              times: [{ at: "10:26" }, { at: "10:29" }, { at: "10:45" }, { at: "10:55" }, { at: "11:03", is: "running" }],
            },
            {
              name: "Stop duplicate refunds",
              href: "#change",
              status: "failed",
              note: "2 of 214 tests. Fixing them now. $12.10 spent",
              times: [{ at: "10:43" }, { at: "11:01", is: "running" }, waiting, { at: "10:59", is: "failed" }, waiting],
            },
            {
              name: "Round tax per line",
              href: "#change",
              status: "cancelled",
              note: "By you, at 11:20. $1.90 spent",
              times: [{ at: "10:55" }, { at: "11:20", is: "cancelled" }, waiting, waiting, waiting],
            },
          ],
        },
        {
          name: "Up next",
          rows: [
            {
              name: "Add a discount field",
              href: "#change",
              status: "queued",
              note: "Starts after Stop duplicate refunds",
              times: [waiting, waiting, waiting, waiting, waiting],
            },
          ],
        },
      ]}
    />
  ),
  timeline: () => (
    <Timeline
      label="What happened"
      groups={[
        {
          name: "Plan",
          note: "9 minutes",
          events: [
            { at: "10:43", what: "Spec confirmed", by: "J. Alvarez", person: true },
            { at: "10:47", what: "Plan written", link: { href: "#result", text: "Read the plan" }, by: "Claude Opus 5.6", cost: "$1.40" },
            { at: "10:49", what: "Plan sent back", why: "It didn’t say what happens when a refund is tried again.", by: "GPT-6.2 Sol", cost: "$0.50" },
          ],
        },
        {
          name: "Checks",
          note: "2 minutes",
          events: [
            {
              at: "11:01",
              is: "failed",
              what: "2 of 214 tests failed",
              why: "Both cover the same refund asked for twice at the same moment.",
              link: { href: "#result", text: "See the two failures" },
              by: "Your own CI",
            },
          ],
        },
        {
          name: "Code, second try",
          note: "2 minutes so far",
          events: [
            {
              at: "11:01",
              is: "running",
              what: "Fixing the two failed tests",
              why: "It changes how a refund is locked while it is being paid.",
              by: "Claude Opus 5.6",
              cost: "$1.60",
            },
          ],
        },
      ]}
    />
  ),
  table: () => <Tables />,
  log: () => (
    <>
      <Log batches={failing} live />
      <section className="form31-log" aria-label="Log with long lines not wrapped">
        <div className="form31-log-text form31-log-unwrapped form31-output" tabIndex={0}>
          <div className="form31-log-batch">
            <div className="form31-log-line" data-line="1">
              <span>refund_test.go:188: the second request got status 200, want 409 because the first one still holds the invoice, and the refund was paid twice to the same customer on the same day</span>
            </div>
          </div>
        </div>
        <p className="form31-log-end"><span>The end of the log, 1 line</span></p>
      </section>
    </>
  ),
  bar: () => (
    <>
      <TopBar name="Form 31" href="#top" links={[{ text: "Work", href: "#work", current: true }, { text: "Docs", href: "#docs" }]} />
      <div className="ground form31-steel">
        <p className="form31-opening">Opening</p>
        <a className="form31-button form31-button-primary" href="#start">Get started</a>
        <div className="form31-card form31-card-waiting form31-canary">
          <h3 className="form31-card-title">A card on steel</h3>
          <div className="form31-actions"><a className="form31-button form31-button-primary" href="#review">Review and approve</a></div>
        </div>
      </div>
    </>
  ),
  buttons: () => (
    <div className="form31-actions">
      <Button kind="primary">Approve and merge</Button>
      <Button>Send back</Button>
      <Button kind="quiet">Read the diff</Button>
    </div>
  ),
  growing: () => <Growing />,
  finished: () => <Log batches={failing} />,
  "every-event": () => (
    <Timeline
      label="What happened"
      groups={[{ name: "Code", note: "2 minutes", events: [{ at: "10:44", what: "Lease renewed", by: "Form 31", type: "lease.renewed" }] }]}
    />
  ),
};

const failing: LogBatch[] = [
  {
    firstLine: 1,
    lines: [
      "form31-checks: running make test",
      "connecting to postgres://billing:[masked]@localhost:5432/billing_test",
      "ok    acme.dev/billing/export  2.114s",
    ],
  },
  {
    firstLine: 4,
    lines: [
      "--- FAIL: TestRefundAskedTwiceAtOnce (0.31s)",
      "    refund_test.go:142: 2 refunds were paid for invoice 2031, want 1",
      "--- FAIL: TestRefundRetriedWhilePaying (0.28s)",
      "    refund_test.go:188: the second request got status 200, want 409 because the first one still holds the invoice",
      "FAIL",
    ],
  },
];

const models = [
  { name: "GPT-6.2 Sol", runs: 12, cost: 8.15 },
  { name: "Claude Opus 5.6", runs: 31, cost: 104.6 },
];

function Tables() {
  const [sort, setSort] = useState<TableSort>({ column: "Model", direction: "descending" });
  const sorted = models.toSorted((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Table
        label="Models"
        columns={[
          { name: "Model", cell: (model) => model.name, sortable: true },
          { name: "Runs", cell: (model) => model.runs, number: true },
          { name: "Cost", cell: (model) => `$${model.cost.toFixed(2)}`, number: true },
        ]}
        rows={sort.direction === "ascending" ? sorted : sorted.toReversed()}
        rowKey={(model) => model.name}
        sort={sort}
        onSort={setSort}
      />
      <Table
        label="Finished changes"
        columns={[{ name: "Change", cell: () => "" }, { name: "Cost", cell: () => "", number: true }]}
        rows={[]}
        rowKey={String}
        empty="No change has finished yet. A change is listed here once it merges."
      />
    </>
  );
}

// A running log that a test adds lines to.
function Growing() {
  const [batches, setBatches] = useState<LogBatch[]>([{ firstLine: 41, lines: linesFrom(41) }]);
  const [live, setLive] = useState(true);
  Object.assign(window, {
    addLines: () =>
      setBatches((now) => {
        const firstLine = 41 + now.length * 40;
        return [...now, { firstLine, lines: linesFrom(firstLine) }];
      }),
    addEarlier: () => setBatches((now) => [{ firstLine: 1, lines: linesFrom(1) }, ...now]),
    end: () => setLive(false),
  });
  return <Log batches={batches} live={live} />;
}

function linesFrom(first: number) {
  return Array.from({ length: 40 }, (_, i) => `line ${first + i}${i % 10 === 0 ? " Found a.b (1)" : ""}`);
}

Object.assign(window, {
  show(name: string, picture: string) {
    const place = document.querySelector(`[data-picture="${picture}"]`);
    const example = examples[name];
    if (!place || !example) throw new Error(`no example ${name} for ${picture}`);
    createRoot(place).render(example());
  },
});
