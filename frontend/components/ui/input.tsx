import clsx from "clsx";
import { forwardRef } from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  error?: string;
  label: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, error, label, id, ...props },
  ref
) {
  const inputId = id || label.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="text-sm text-wiser-text/90">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className={clsx(
          "w-full rounded-xl border border-wiser-neon/20 bg-white/5 px-4 py-3 text-sm text-wiser-text outline-none transition",
          "placeholder:text-wiser-soft focus:border-wiser-neon focus:ring-2 focus:ring-wiser-neon/30",
          "disabled:opacity-60",
          error && "border-red-500/70 focus:border-red-500 focus:ring-red-500/30",
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
});
