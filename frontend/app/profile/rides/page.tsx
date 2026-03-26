"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";

const mockRides = [
  { id: "WR-1024", route: "Andheri to Powai", date: "2026-03-18", savedKg: 2.4 },
  { id: "WR-1017", route: "Bandra to BKC", date: "2026-03-14", savedKg: 1.6 },
];

export default function PastRidesPage() {
  return (
    <AppShell title="Past Rides" subtitle="Your completed greener trips">
      <div className="space-y-3">
        {mockRides.map((ride) => (
          <Card key={ride.id} className="space-y-2">
            <p className="text-xs uppercase tracking-wide text-wiser-soft">{ride.id}</p>
            <p className="text-sm font-medium text-wiser-text">{ride.route}</p>
            <div className="flex items-center justify-between text-xs text-wiser-soft">
              <span>{ride.date}</span>
              <span className="text-emerald-300">Saved {ride.savedKg} kg CO2</span>
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
