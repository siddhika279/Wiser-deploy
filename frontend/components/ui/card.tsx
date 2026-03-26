import clsx from "clsx";

type CardProps = {
  className?: string;
  children: React.ReactNode;
};

export function Card({ className, children }: CardProps) {
  return <section className={clsx("glass-card rounded-2xl p-5", className)}>{children}</section>;
}
