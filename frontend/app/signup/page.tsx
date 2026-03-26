"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input"; // NEW: Password input with visibility toggle
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { loginUser, mergeProfileData, signupUser } from "@/services/auth-service";
import Link from "next/link";
import { useAuthContext } from "@/components/providers/auth-provider";
import type { Gender, SignupPayload } from "@/types/user";

type FormErrors = Partial<Record<keyof SignupPayload, string>>;

const defaultForm: SignupPayload = {
  name: "",
  email: "",
  password: "",
  phone: "",
  gender: "Male",
  isDriver: false,
};

export default function SignupPage() {
  const [form, setForm] = useState<SignupPayload>(defaultForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuthContext();

  const returnTo = searchParams.get("returnTo") || "/ride";

  const isValidEmail = useMemo(
    () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email),
    [form.email]
  );

  function validateForm() {
    const nextErrors: FormErrors = {};
    if (!form.name.trim()) nextErrors.name = "Name is required";
    if (!form.email.trim() || !isValidEmail) nextErrors.email = "Please enter a valid email";
    if (!form.password || form.password.length < 8) {
      nextErrors.password = "Password should be at least 8 characters";
    }
    if (!form.phone?.trim() || (form.phone && form.phone.length < 6)) { // FIXED: Safe phone validation
      nextErrors.phone = "Phone number is required";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError("");
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const signupData = await signupUser(form);
      const loginData = await loginUser(form.email, form.password);
      const merged = mergeProfileData(form, signupData);
      setSession(loginData.token, merged);
      router.replace(returnTo);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Signup failed";
      setApiError(message);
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
            <h1 className="text-3xl font-semibold tracking-tight gradient-text">Join WISER</h1>
            <p className="mt-2 text-sm text-wiser-soft">
              Create your account and start riding greener.
            </p>
          </div>

          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <Input
              label="Name"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Your full name"
              autoComplete="name"
              error={errors.name}
              required
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
              required
            />
            <PasswordInput
              label="Password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={errors.password}
              required
            />
            <Input
              label="Phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="+91 98765 43210"
              autoComplete="tel"
              error={errors.phone}
              required
            />

            <fieldset className="space-y-2">
              <legend className="text-sm text-wiser-text/90">Gender</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["Male", "Female"] as Gender[]).map((gender) => (
                  <button
                    key={gender}
                    type="button"
                    className={`rounded-xl border px-4 py-2 text-sm transition ${
                      form.gender === gender
                        ? "border-wiser-neon bg-wiser-neon/15 text-wiser-neon"
                        : "border-zinc-700 bg-zinc-900/70 text-zinc-300"
                    }`}
                    onClick={() => setForm((prev) => ({ ...prev, gender }))}
                  >
                    {gender}
                  </button>
                ))}
              </div>
            </fieldset>

            <ToggleSwitch
              checked={form.isDriver}
              onChange={(isDriver) => setForm((prev) => ({ ...prev, isDriver }))}
              label="Are you a driver?"
            />

            <AnimatePresence>
              {apiError && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-sm text-red-300"
                >
                  {apiError}
                </motion.p>
              )}
            </AnimatePresence>

            <Button type="submit" isLoading={isLoading}>
              Create Account
            </Button>

            <p className="text-center text-sm text-wiser-soft">
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-wiser-neon hover:underline">
                Login
              </Link>
            </p>
          </form>
        </Card>
      </motion.div>
    </main>
  );
}
