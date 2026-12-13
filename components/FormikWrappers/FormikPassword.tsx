import React, { useState } from "react";
import { Field } from "formik";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@lib/utils";
import { fieldA11y, FieldLabel, FieldError } from "./fieldA11y";

const inputClass =
  "neon-focus w-full rounded-lg border border-white/[0.08] bg-white/[0.04] backdrop-blur-sm px-3 py-3 pr-10 font-body text-sm text-white outline-none transition-all duration-300 placeholder:text-white/30 shadow-[inset_0_1px_3px_rgba(0,0,0,0.3),inset_0_-1px_0_rgba(255,255,255,0.04)] hover:border-white/[0.15] hover:bg-white/[0.06]";

/**
 * A Formik password input with a show/hide toggle. `label`, `showLabel` and
 * `id` work as in FormikInput.
 */
export const FormikPassword = ({
  field: { ...fields },
  form: { touched, errors },
  styles,
  label,
  showLabel,
  labelClassName,
  id,
  ...props
}: any) => {
  const [showPassword, setShowPassword] = useState(false);
  const a11y = fieldA11y({
    name: fields.name,
    id,
    touched,
    errors,
    describedBy: props["aria-describedby"]
  });

  const togglePasswordVisibility = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowPassword(!showPassword);
  };

  return (
    <>
      <FieldLabel
        htmlFor={a11y.inputId}
        visible={showLabel}
        className={labelClassName}
      >
        {label}
      </FieldLabel>
      <div className="relative w-full">
        <Field
          {...props}
          {...fields}
          {...a11y.inputProps}
          type={showPassword ? "text" : "password"}
          placeholder={label}
          className={cn(inputClass, a11y.isInvalid && "border-neon-pink")}
        />
        <button
          type="button"
          onClick={togglePasswordVisibility}
          aria-label={showPassword ? "Hide password" : "Show password"}
          aria-controls={a11y.inputId}
          className="absolute right-2.5 top-1/2 flex -translate-y-1/2 cursor-pointer items-center justify-center rounded border-none bg-transparent p-1 text-white/60 transition-opacity hover:text-white/80 focus:text-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
        >
          {showPassword ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
      <FieldError id={a11y.errorId}>{a11y.error}</FieldError>
    </>
  );
};
