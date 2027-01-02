// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "./button";
import { cardClasses } from "./card";
import { Choices, TextField, type Choice } from "./fields";

export interface Answer {
  /** The name of the offered answer, or null for an answer in the person's own words alone. */
  choice: string | null;
  words: string;
}

export interface QuestionProps {
  question: string;
  /** The answers it offers, each with what follows from it. "Something else" is added. */
  choices: readonly Choice[];
  onAnswer: (answer: Answer) => void;
  /** The answer was sent, and the work has not started again yet. */
  isBusy?: boolean;
}

const other = "Something else";

/** The card on a question's own page. */
export function Question({ question, choices, onAnswer, isBusy = false }: QuestionProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [missing, setMissing] = useState<"answer" | "words" | null>(null);
  const first = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const title = useId();

  const choice = picked === other ? null : picked;
  const own = words.trim();
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (isBusy) return;
    if (choice === null && own === "") {
      setMissing(picked === null ? "answer" : "words");
      (picked === null ? first : field).current?.focus();
      return;
    }
    onAnswer({ choice, words: own });
  };

  return (
    <form className={cardClasses.next} aria-labelledby={title} onSubmit={send} noValidate>
      <h2 className="form31-card-title" id={title}>{question}</h2>
      {isBusy ? <p>Your answer: {[choice, own].filter(Boolean).join(". ")}</p> : (
        <>
          <Choices
            labelledBy={title}
            choices={[...choices, { name: other, then: "Say what it should do below." }]}
            value={picked}
            onChange={(name) => {
              setPicked(name);
              setMissing(null);
            }}
            error={missing === "answer" ? "Pick an answer, or write your own." : undefined}
            firstRef={first}
          />
          <TextField
            label="Your answer, in your own words"
            rows={4}
            value={words}
            onChange={(value) => {
              setWords(value);
              setMissing(null);
            }}
            help="You can leave this empty if you picked an answer above."
            error={missing === "words" ? "Write what it should do." : undefined}
            inputRef={field}
          />
        </>
      )}
      <div className="form31-actions">
        <Button kind="primary" type="submit" isBusy={isBusy} busyLabel="Resuming">Answer and resume</Button>
      </div>
    </form>
  );
}

export interface CancelChangeProps {
  /** The name of the change. */
  name: string;
  onCancel: () => void;
  isBusy?: boolean;
}

/** Cancels a change for good, after it has asked once more in the same place. */
export function CancelChange({ name, onCancel, isBusy = false }: CancelChangeProps) {
  const [asks, setAsks] = useState(false);
  const start = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  const id = useId();

  // The focus goes to what has taken the place of the pressed button.
  useEffect(() => {
    if (asks) confirm.current?.focus();
    else if (opened.current) start.current?.focus();
    opened.current = asks;
  }, [asks]);

  if (!asks) {
    return (
      <section className="form31-cancel">
        <h3>You don’t want this change any more?</h3>
        <div><Button kind="destructive" ref={start} onPress={() => setAsks(true)}>Cancel this change</Button></div>
      </section>
    );
  }
  return (
    <div
      ref={confirm}
      className="form31-confirm form31-sheet"
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      tabIndex={-1}
      onKeyDown={(event) => event.key === "Escape" && !isBusy && setAsks(false)}
    >
      <h3 id={`${id}-title`}>Cancel “{name}”?</h3>
      <p id={`${id}-text`}>Work on it stops for good, and nothing is merged. What happened so far stays in the record.</p>
      <div className="form31-actions">
        <Button kind="confirm" isBusy={isBusy} busyLabel="Cancelling" onPress={onCancel}>Cancel this change</Button>
        <Button isDisabled={isBusy} onPress={() => setAsks(false)}>Keep this change</Button>
      </div>
    </div>
  );
}
