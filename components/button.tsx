// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";

export interface ButtonProps extends Omit<AriaButtonProps, "className" | "style"> {
  /** At most one primary button on a card or page. Quiet is for the least important. */
  kind?: "primary" | "plain" | "quiet";
}

const classes = {
  primary: "form31-button form31-button-primary",
  plain: "form31-button",
  quiet: "form31-button form31-button-quiet",
};

export function Button({ kind = "plain", ...rest }: ButtonProps) {
  return <AriaButton {...rest} className={classes[kind]} />;
}
