"use client";

import { motion } from "framer-motion";
import { BottomTabBar } from "@/components/navigation/bottom-tab-bar";

type AppShellProps = {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ title, subtitle, rightAction, children }: AppShellProps) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-black px-4 pb-28 pt-7">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight gradient-text">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-wiser-soft">{subtitle}</p>}
        </div>
        {rightAction ? <div className="shrink-0">{rightAction}</div> : null}
      </header>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.section>

      <BottomTabBar />
    </main>
  );
}
