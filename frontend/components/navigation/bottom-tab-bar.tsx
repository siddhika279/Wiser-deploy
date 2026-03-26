"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BusFront, CarFront, UserRound } from "lucide-react";
import clsx from "clsx";

const tabs = [
  { href: "/ride", label: "Ride", icon: CarFront },
  { href: "/public-transport", label: "Public Transport", icon: BusFront }, // FIXED: Correct route
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-wiser-neon/20 bg-black/80 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur-xl">
      <ul className="grid grid-cols-3 gap-2">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                className={clsx(
                  "flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] transition",
                  active
                    ? "bg-wiser-neon/20 text-wiser-neon"
                    : "text-wiser-soft hover:bg-white/5 hover:text-wiser-text"
                )}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
