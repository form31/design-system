// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { ReactNode, Ref } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { Sign } from "./status";

export interface ButtonProps extends Omit<AriaButtonProps, "className" | "style" | "children" | "isPending"> {
  children: ReactNode;
  /**
   * At most one primary button on a card or page. Quiet is for the least
   * important. Destructive is for what cannot be undone, and confirm only for
   * the button that does it, where it asks once more.
   */
  kind?: "primary" | "plain" | "quiet" | "destructive" | "confirm";
  /** What the button says while it is busy, in the present tense, such as "Resuming". */
  busyLabel?: string;
  /** The action has started. The button keeps the focus and does nothing when pressed. */
  isBusy?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const classes = {
  primary: "form31-button form31-button-primary",
  plain: "form31-button",
  quiet: "form31-button form31-button-quiet",
  destructive: "form31-button form31-button-destructive",
  confirm: "form31-button form31-button-confirm",
};

export function Button({ kind = "plain", busyLabel, isBusy = false, children, ...rest }: ButtonProps) {
  return (
    <AriaButton {...rest} isPending={isBusy} className={classes[kind]}>
      {busyLabel === undefined ? children : (
        <>
          <span className="form31-button-label">{children}</span>
          <span className="form31-button-busy"><Sign of="running" /> {busyLabel}</span>
        </>
      )}
    </AriaButton>
  );
}
