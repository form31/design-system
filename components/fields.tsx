// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { Ref } from "react";
import {
  Checkbox as AriaCheckbox, FieldError, Input, Label, RadioButton, RadioField, RadioGroup, Text, TextArea, TextField as AriaTextField,
} from "react-aria-components";
import { Sign } from "./status";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  help?: string;
  /** What to enter. Give it once the person has left the field or sent the form. It takes the place of the help. */
  error?: string | undefined;
  isReadOnly?: boolean;
  /** As many characters as the value is expected to have. */
  size?: number;
  /** More than one line, this many high. */
  rows?: number;
  inputRef?: Ref<HTMLInputElement & HTMLTextAreaElement>;
}

export function TextField({ label, value, onChange, onBlur, help, error, isReadOnly = false, size, rows, inputRef }: TextFieldProps) {
  return (
    <AriaTextField
      className="form31-form-field"
      validationBehavior="aria"
      value={value}
      isReadOnly={isReadOnly}
      isInvalid={error !== undefined}
      {...(onChange && { onChange })}
      {...(onBlur && { onBlur })}
    >
      <Label className="form31-label">{label}</Label>
      {rows === undefined ? <Input className="form31-field" size={size} ref={inputRef} /> : <TextArea className="form31-field" rows={rows} ref={inputRef} />}
      {help !== undefined && error === undefined && <Text slot="description" elementType="p" className="form31-help">{help}</Text>}
      <Problem>{error}</Problem>
    </AriaTextField>
  );
}

export interface Choice {
  name: string;
  /** What follows from it. */
  then?: string;
  isDisabled?: boolean;
}

export interface ChoicesProps {
  /** Shown above the choices. Without it, give the id of the heading that asks. */
  label?: string;
  labelledBy?: string;
  choices: readonly Choice[];
  /** The name of the picked one. Nothing is picked in advance for a question. */
  value: string | null;
  onChange: (name: string) => void;
  error?: string | undefined;
  firstRef?: Ref<HTMLInputElement>;
}

/** One answer out of a few. */
export function Choices({ label, labelledBy, choices, value, onChange, error, firstRef }: ChoicesProps) {
  return (
    <RadioGroup
      className="form31-group"
      validationBehavior="aria"
      value={value}
      onChange={onChange}
      isInvalid={error !== undefined}
      {...(labelledBy !== undefined && { "aria-labelledby": labelledBy })}
    >
      {label !== undefined && <Label className="form31-label">{label}</Label>}
      {choices.map((choice, i) => (
        <RadioField
          key={choice.name}
          className="form31-choice"
          value={choice.name}
          isDisabled={choice.isDisabled ?? false}
          {...(i === 0 && firstRef && { inputRef: firstRef })}
        >
          <RadioButton className="">
            <span className="form31-radio-mark" aria-hidden="true" /> {choice.name}
          </RadioButton>
          {choice.then !== undefined && <Text slot="description" elementType="p">{choice.then}</Text>}
        </RadioField>
      ))}
      <Problem>{error}</Problem>
    </RadioGroup>
  );
}

export interface CheckboxProps {
  children: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  isDisabled?: boolean;
}

/** Turns one thing on or off. */
export function Checkbox({ children, ...rest }: CheckboxProps) {
  return (
    <AriaCheckbox {...rest} className="form31-check">
      <span className="form31-check-box" aria-hidden="true" /> {children}
    </AriaCheckbox>
  );
}

function Problem({ children }: { children: string | undefined }) {
  return (
    <FieldError elementType="p" className="form31-error">
      <Sign of="failed" /> <span>{children}</span>
    </FieldError>
  );
}
