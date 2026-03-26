"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";

export default function TransportPage() {
  return (
    <AppShell title="Public Transport" subtitle="Eco-friendly alternatives">
      <Card>
        <h2 className="text-lg font-semibold text-wiser-text">Transit recommendations</h2>
        <p className="mt-2 text-sm text-wiser-soft">
          Integrate buses and metro data here to complete your multi-modal journey planner.
        </p>
      </Card>
    </AppShell>
  );
}
