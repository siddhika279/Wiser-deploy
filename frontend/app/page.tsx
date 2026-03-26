"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/ride");
  }, [router]);

  return <div className="min-h-dvh bg-black" />;
}
