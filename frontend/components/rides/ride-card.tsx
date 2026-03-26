"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Ride } from "@/services/ride-service";

export function RideCard({
  ride,
  onRequestJoin,
  isRequesting,
  isAuthenticated = true,
}: {
  ride: Ride & { driver?: { name: string; email: string } };
  onRequestJoin: () => void;
  isRequesting?: boolean;
  isAuthenticated?: boolean;
}) {
  const router = useRouter();
  const dt = new Date(ride.departureTime);

  const handleCardClick = () => {
    if (!isAuthenticated) {
      router.push("/login?returnTo=/ride");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.2 }}
      onClick={handleCardClick}
      className={!isAuthenticated ? "cursor-pointer" : ""}
    >
      <Card className={`space-y-3 ${!isAuthenticated ? "hover:border-wiser-neon/40 transition-colors" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-wiser-text">{ride.sourceName} → {ride.destName}</p>
            <p className="mt-1 text-xs text-wiser-soft">
              {dt.toLocaleDateString()} • {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-wiser-soft">Seats</p>
            <p className="text-sm font-semibold text-wiser-neon">{ride.seatsRemaining}/{ride.totalSeats}</p>
          </div>
        </div>

        <div className="rounded-xl border border-wiser-neon/15 bg-white/5 p-3 text-xs text-wiser-soft">
          <p>
            <span className="text-wiser-text/90">Provider:</span>{" "}
            {ride.driver?.name || "Driver"} ({ride.driver?.email || "—"})
          </p>
          <p className="mt-1">
            <span className="text-wiser-text/90">Phone:</span> unavailable (backend doesn't expose it here)
          </p>
        </div>

        {isAuthenticated ? (
          <Button type="button" onClick={onRequestJoin} isLoading={isRequesting}>
            Request to Join
          </Button>
        ) : (
          <div className="text-center">
            <p className="text-xs text-wiser-soft">Click to login and view details</p>
          </div>
        )}
      </Card>
    </motion.div>
  );
}

