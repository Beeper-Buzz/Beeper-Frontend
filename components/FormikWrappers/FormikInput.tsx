import React from "react";
import { Field } from "formik";
import { cn } from "@lib/utils";
import { fieldA11y, FieldLabel, FieldError } from "./fieldA11y";

const inputClass =
  "neon-focus w-full rounded-lg border border-white/[0.08] bg-white/[0.04] backdrop-blur-sm px-3 py-3 font-body text-sm text-white outline-none transition-all duration-300 placeholder:text-white/30 shadow-[inset_0_1px_3px_rgba(0,0,0,0.3),inset_0_-1px_0_rgba(255,255,255,0.04)] hover:border-white/[0.15] hover:bg-white/[0.06]";

/**
 * A Formik text input. `label` names the input (a screen-reader-only label,
 * or a visible one with `showLabel`) and is also its placeholder; `id`
 * defaults to the field name.
 */
export const FormikInput = ({
  field: { ...fields },
  form: { touched, errors },
  styles,
  label,
  showLabel,
  labelClassName,
  id,
  ...props
}: any) => {
  const a11y = fieldA11y({
    name: fields.name,
    id,
    touched,
    errors,
    describedBy: props["aria-describedby"]
  });

  return (
    <>
      <FieldLabel
        htmlFor={a11y.inputId}
        visible={showLabel}
        className={labelClassName}
      >
        {label}
      </FieldLabel>
      <Field
        {...props}
        {...fields}
        {...a11y.inputProps}
        placeholder={label}
        className={cn(inputClass, a11y.isInvalid && "border-neon-pink")}
      />
      <FieldError id={a11y.errorId}>{a11y.error}</FieldError>
    </>
  );
};
