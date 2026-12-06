import React from "react";
import { ChevronDown } from "lucide-react";
import { Field } from "./Field";

interface Option {
  value: string;
  label: string;
}

interface SelectFieldProps extends Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  "children"
> {
  label: string;
  options: Option[];
  error?: string;
  required?: boolean;
  help?: string;
  placeholder?: string;
}

export function SelectField({
  label,
  options,
  error,
  required,
  help,
  placeholder,
  className,
  ...props
}: SelectFieldProps) {
  return (
    <Field
      label={label}
      error={error}
      required={required}
      help={help}
      className={className}
    >
      {/* The browser's own arrow sits hard against the right edge (and differs per browser), so it is hidden
          and drawn here, inset like the Client picker's. */}
      <div className="relative">
        <select
          className={`w-full appearance-none pl-3 pr-9 py-2 rounded-md border text-sm font-normal text-ink-primary bg-white focus:outline-none focus:ring-2 transition-all disabled:opacity-60 ${
            error
              ? "border-danger-red focus:border-danger-red focus:ring-danger-red/20"
              : "border-field-border focus:border-brand focus:ring-brand/20"
          }`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"
        />
      </div>
    </Field>
  );
}
