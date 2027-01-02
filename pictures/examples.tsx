// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { createRoot } from "react-dom/client";
import { useState, type ReactNode } from "react";
import { Button, CancelChange, Card, Checkbox, Choices, Log, Question, Status, Table, TextField, Timeline, Timetable, TopBar, type Answer, type LogBatch, type TableSort } from "../components/index";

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
    <>
      <div className="form31-actions">
        <Button kind="primary">Approve and merge</Button>
        <Button>Send back</Button>
        <Button kind="quiet">Read the diff</Button>
      </div>
      <div className="form31-actions">
        <Button kind="destructive">Cancel this change</Button>
        <Button kind="confirm">Cancel this change</Button>
      </div>
      <div className="form31-actions">
        <Button kind="primary" isBusy busyLabel="Resuming">Answer and resume</Button>
        <Button kind="confirm" isBusy busyLabel="Cancelling">Cancel this change</Button>
      </div>
      <div className="form31-actions">
        <Button kind="primary" isDisabled>Approve and merge</Button>
        <Button isDisabled>Next</Button>
        <Button kind="quiet" isDisabled>Read the diff</Button>
      </div>
    </>
  ),
  cards: () => (
    <>
      <Card is="next" note="Approval" title="Retry failed invoice exports" actions={<Button kind="primary">Review and approve</Button>}>
        <p>The checks passed. The reviewer left one note for you to read.</p>
      </Card>
      <Card is="waiting" note="Question" title="Round tax per line or per invoice?" actions={<><Button>Per line</Button><Button>Per invoice</Button></>} />
      <Card is="done" title="Show tax on draft invoices"><p>Approved by J. Alvarez at 10:58 am.</p></Card>
    </>
  ),
  fields: () => (
    <>
      <TextField label="Name of the change" size={30} value="Round tax per line" help="It is shown in every list." />
      <TextField label="Most it may spend" size={8} value="ten" help="In dollars." error="Enter an amount in dollars, such as 25.00." />
      <TextField label="Track" size={20} value="feature" isReadOnly />
      <TextField label="What should change" rows={3} value="" help="The agent reads this before it starts again." />
    </>
  ),
  choices: () => <Picks />,
  question: () => <QuestionPage />,
  asking: () => <Asking />,
  cancelling: () => <Cancelling />,
  acted: () => <Acted />,
  growing: () => <Growing />,
  finished: () => <Log batches={failing} />,
  "every-event": () => (
    <Timeline
      label="What happened"
      groups={[{ name: "Code", note: "2 minutes", events: [{ at: "10:44", what: "Lease renewed", by: "Form 31", type: "lease.renewed" }] }]}
    />
  ),
};

function Picks() {
  const [round, setRound] = useState<string | null>("Per line");
  const [tell, setTell] = useState(true);
  const [every, setEvery] = useState(false);
  return (
    <>
      <Choices
        label="How should it round?"
        value={round}
        onChange={setRound}
        choices={[
          { name: "Per line", then: "The example in the spec is corrected." },
          { name: "Per invoice", then: "The sentence in the spec is changed." },
          { name: "Not at all", then: "Only for a country without cents.", isDisabled: true },
        ]}
      />
      <Choices label="Which branch?" value={null} onChange={() => {}} choices={[{ name: "main" }, { name: "release" }]} error="Pick a branch." />
      <div><Checkbox isSelected={tell} onChange={setTell}>Tell me when it is done</Checkbox></div>
      <div><Checkbox isSelected={every} onChange={setEvery}>Show every event</Checkbox></div>
      <div><Checkbox isSelected={false} onChange={() => {}} isDisabled>Use the relay</Checkbox></div>
    </>
  );
}

const asked = {
  question: "Should tax be rounded per line or per invoice?",
  choices: [
    { name: "Per line", then: "The example in the spec is corrected to $0.69." },
    { name: "Per invoice", then: "The sentence in the spec is changed, and the plan is checked again." },
  ],
};

function QuestionPage() {
  return (
    <>
      <div className="form31-beside">
        <div className="form31-reason">
          <section>
            <h3>Why it asks</h3>
            <p>The spec and its example give different totals, so either answer breaks one of them.</p>
            <dl className="form31-sources">
              <div><dt>The spec says</dt><dd>“Tax is rounded on each line of the invoice.”</dd></div>
              <div><dt>Its example shows</dt><dd>Three lines of $3.35 at 7% with $0.70 of tax. Rounded on each line, the tax is $0.69.</dd></div>
            </dl>
            <a href="#spec">Read the whole spec</a>
          </section>
          <section>
            <h3>Where the work stands</h3>
            <dl className="form31-facts">
              <div><dt>Done</dt><dd>The plan is agreed</dd></div>
              <div><dt>Stopped at</dt><dd>Code, before any file changed</dd></div>
              <div><dt>Spent</dt><dd>$1.90 of $25.00</dd></div>
            </dl>
            <a href="#timeline">See what happened</a>
          </section>
        </div>
        <Question {...asked} onAnswer={() => {}} />
      </div>
      <CancelChange name="Round tax per line" onCancel={() => {}} />
    </>
  );
}

// A question that a test answers, and can refuse.
function Asking() {
  const [busy, setBusy] = useState(false);
  const [answers] = useState<Answer[]>([]);
  Object.assign(window, { answers, refuse: () => setBusy(false) });
  return (
    <Question
      {...asked}
      isBusy={busy}
      onAnswer={(answer) => {
        answers.push(answer);
        setBusy(true);
      }}
    />
  );
}

function Cancelling() {
  const [times, setTimes] = useState(0);
  Object.assign(window, { cancelled: times });
  return <CancelChange name="Round tax per line" isBusy={times > 0} onCancel={() => setTimes(times + 1)} />;
}

// What the page shows after the person has answered or cancelled. The test
// answers and presses the buttons first.
function Acted() {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Question {...asked} isBusy={busy} onAnswer={() => setBusy(true)} />
      <CancelChange name="Round tax per line" onCancel={() => {}} />
      <Card is="done" title="You cancelled this change">
        <p>At 11:20 am. Nothing was merged, and it spent $1.90.</p>
        <a href="#timeline">See what happened</a>
      </Card>
    </>
  );
}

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
