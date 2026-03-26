"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { fetchProfile } from "@/services/auth-service";
import type { UserProfile } from "@/types/user";
import { useAuthContext } from "@/components/providers/auth-provider";
import { LogOut } from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const { token, user, logout, setSession } = useAuthContext();

  useEffect(() => {
    if (!token) {
      setProfile(null);
      return;
    }

    if (user) setProfile(user);

    fetchProfile(token)
      .then((res) => {
        const merged: UserProfile = {
          name: res.user.name,
          email: res.user.email,
          phone: user?.phone || res.user.phone,
          gender: user?.gender,
          isDriver: user?.isDriver ?? false,
          carbonSavedKg: user?.carbonSavedKg ?? 32.4,
          carbonSaved: res.user.carbonSaved ?? 0, // NEW: Include carbon saved from public transport
        };
        setProfile(merged);
        setSession(token, merged);
      })
      .catch(() => {
        setProfile(user || null);
      });
  }, [router, setSession, token, user]);

  function handleLogout() {
    logout();
    router.replace("/ride");
  }

  if (!token) {
    return (
      <AppShell title="Profile" subtitle="Your sustainability dashboard">
        <Card className="space-y-2">
          <p className="text-sm text-wiser-soft">You’re browsing as a guest.</p>
          <button
            type="button"
            onClick={() => router.push("/login?returnTo=/profile")}
            className="mt-2 w-full rounded-xl bg-wiser-gradient px-4 py-3 text-sm font-semibold text-black"
          >
            Login to view profile
          </button>
        </Card>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto min-h-dvh w-full max-w-md bg-black px-4 py-10">
        <div className="h-6 w-40 animate-pulse rounded bg-zinc-800" />
      </main>
    );
  }

  return (
    <AppShell
      title="Profile"
      subtitle="Your sustainability dashboard"
      rightAction={
        <button
          type="button"
          onClick={handleLogout}
          className="grid h-10 w-10 place-items-center rounded-xl border border-wiser-neon/15 bg-white/5 text-wiser-text transition hover:bg-white/10"
          aria-label="Logout"
        >
          <LogOut size={18} />
        </button>
      }
    >
      <div className="space-y-4">
        <Card className="space-y-3">
          <ProfileRow label="Name" value={profile.name} />
          <ProfileRow label="Email" value={profile.email} />
          <ProfileRow label="Phone" value={profile.phone || "-"} />
          <ProfileRow label="Gender" value={profile.gender || "-"} />
          <ProfileRow label="Driver Status" value={profile.isDriver ? "Driver" : "Passenger"} />
        </Card>

        <Card className="grid grid-cols-2 gap-3">
          <Link
            href="/profile/rides"
            className="rounded-xl border border-wiser-neon/25 bg-white/5 px-4 py-4 text-center text-sm font-medium text-wiser-neon transition hover:bg-wiser-neon/10"
          >
            Past Rides
          </Link>
          <button className="rounded-xl border border-wiser-emerald/30 bg-emerald-500/10 px-4 py-4 text-center text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20">
            Carbon Saved: {profile.carbonSaved?.toFixed(1) ?? "0.0"} units 🌱
          </button>
        </Card>
      </div>
    </AppShell>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
      <span className="text-wiser-soft">{label}</span>
      <span className="font-medium text-wiser-text">{value}</span>
    </div>
  );
}
