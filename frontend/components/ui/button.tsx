import clsx from "clsx";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  isLoading?: boolean;
};

export function Button({ className, isLoading, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "relative inline-flex h-11 w-full items-center justify-center rounded-xl bg-wiser-gradient px-4 text-sm font-semibold text-black transition",
        "shadow-glass active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70",
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />
      ) : (
        children
      )}
    </button>
  );
}
