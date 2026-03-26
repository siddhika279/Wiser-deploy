"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input"; // NEW: Password input with visibility toggle
import { fetchProfile, loginUser } from "@/services/auth-service";
import { useAuthContext } from "@/components/providers/auth-provider";
import type { UserProfile } from "@/types/user";

type FormState = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuthContext();

  const [form, setForm] = useState<FormState>({ email: "", password: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<FormState>>({});
  const [isLoading, setIsLoading] = useState(false);

  const returnTo = searchParams.get("returnTo") || "/ride";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const msg = localStorage.getItem("wiser_auth_notice") || "";
    if (msg) {
      setNotice(msg);
      localStorage.removeItem("wiser_auth_notice");
    }
  }, []);

  const isValidEmail = useMemo(
    () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email),
    [form.email]
  );

  function validate() {
    const next: Partial<FormState> = {};
    if (!form.email.trim() || !isValidEmail) next.email = "Enter a valid email";
    if (!form.password) next.password = "Password is required";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    setIsLoading(true);
    try {
      const login = await loginUser(form.email, form.password);
      const profile = await fetchProfile(login.token);
      if (!profile?.user?.email || !profile?.user?.name) {
        throw new Error("Invalid profile response from server");
      }

      const nextUser: UserProfile = {
        name: profile.user.name,
        email: profile.user.email,
        phone: profile.user.phone,
        gender: profile.user.gender,
        isDriver: Boolean(profile.user.isDriver),
        carbonSavedKg: 32.4,
      };

      setSession(login.token, nextUser);
      router.replace(returnTo);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md items-center bg-black px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="w-full"
      >
        <Card className="space-y-5 p-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight gradient-text">Welcome back</h1>
            <p className="mt-2 text-sm text-wiser-soft">Login to continue your greener journeys.</p>
          </div>

          <AnimatePresence>
            {notice && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-lg border border-wiser-neon/25 bg-wiser-neon/10 px-3 py-2 text-sm text-wiser-text"
              >
                {notice}
              </motion.p>
            )}
          </AnimatePresence>

          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="you@example.com"
              autoComplete="email"
              error={fieldErrors.email}
              required
            />
            <PasswordInput
              label="Password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Your password"
              autoComplete="current-password"
              error={fieldErrors.password}
              required
            />

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-sm text-red-300"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <Button type="submit" isLoading={isLoading}>
              Login
            </Button>

            <p className="text-center text-sm text-wiser-soft">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-medium text-wiser-neon hover:underline">
                Sign up
              </Link>
            </p>
          </form>
        </Card>
      </motion.div>
    </main>
  );
}

