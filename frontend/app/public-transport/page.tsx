"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapView } from "@/components/map-view";
import { PlaceInput } from "@/components/place-input";
import { useAuthContext } from "@/components/providers/auth-provider";
import { fetchPublicTransportRoutes, saveCarbonSavings, type PublicTransportRoute, type TransportStep } from "@/services/public-transport.service";

type LatLng = { lat: number; lng: number };

export default function PublicTransportPage() {
  const router = useRouter();
  const { token, user, isReady } = useAuthContext();

  const [form, setForm] = useState({
    source: "",
    destination: "",
    date: "",
    time: "",
  });

  const [sourceCoords, setSourceCoords] = useState<LatLng | null>(null);
  const [destCoords, setDestCoords] = useState<LatLng | null>(null);
  const [routes, setRoutes] = useState<PublicTransportRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<PublicTransportRoute | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [mapsReady, setMapsReady] = useState(false);

  const origin = useMemo(() => sourceCoords, [sourceCoords]);
  const destination = useMemo(() => destCoords, [destCoords]);

  async function handleSearch() {
    if (!form.source || !form.destination || !form.date || !form.time) {
      setActionError("Please fill all fields");
      return;
    }

    setIsLoading(true);
    setActionError("");
    setActionSuccess("");
    setRoutes([]);

    try {
      const response = await fetchPublicTransportRoutes(
        form.source,
        form.destination,
        form.date,
        form.time
      );
      setRoutes(response.routes);
      if (response.routes.length === 0) {
        setActionError("No routes found for this journey");
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to fetch routes");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSelectRoute(route: PublicTransportRoute) {
    if (!token) {
      router.push("/login?returnTo=/public-transport");
      return;
    }

    setSelectedRoute(route);
    setActionError("");
    setActionSuccess("");

    try {
      const response = await saveCarbonSavings(token, route.distanceKm);
      setActionSuccess(`Great choice! You saved ${response.carbonSaved} units of carbon! 🌱`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to save carbon savings");
    }
  }

  function getTransportIcon(type: TransportStep["type"]) {
    switch (type) {
      case "bus":
        return "🚌";
      case "metro":
        return "🚇";
      case "train":
        return "🚆";
      case "walk":
        return "🚶";
      default:
        return "📍";
    }
  }

  function getStepsSummary(steps: TransportStep[]) {
    const transportTypes = steps
      .filter(step => step.type !== "walk")
      .map(step => step.type.charAt(0).toUpperCase() + step.type.slice(1));
    
    if (transportTypes.length === 0) return "Walk";
    if (transportTypes.length === 1) return transportTypes[0];
    return transportTypes.join(" → ");
  }

  return (
    <AppShell title="Public Transport" subtitle="Find eco-friendly routes">
      <div className="space-y-4">
        {/* Search Form */}
        <Card className="space-y-4 p-4">
          <div className="space-y-3">
            <div>
              <PlaceInput
                label="From"
                placeholder="Enter starting location"
                value={form.source}
                onChangeText={(value) => setForm((p) => ({ ...p, source: value }))}
                onPickPlace={({ description, location }) => {
                  setForm((p) => ({ ...p, source: description }));
                  setSourceCoords({ lat: location.lat, lng: location.lng });
                }}
              />
            </div>

            <div>
              <PlaceInput
                label="To"
                placeholder="Enter destination"
                value={form.destination}
                onChangeText={(value) => setForm((p) => ({ ...p, destination: value }))}
                onPickPlace={({ description, location }) => {
                  setForm((p) => ({ ...p, destination: description }));
                  setDestCoords({ lat: location.lat, lng: location.lng });
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input
                  label="Date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                />
              </div>
              <div>
                <Input
                  label="Time"
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleSearch}
            isLoading={isLoading}
            className="w-full"
          >
            Search Routes
          </Button>
        </Card>

        {/* Map */}
        {origin && destination && (
          <Card className="p-4">
            <MapView
              origin={origin}
              destination={destination}
              onMapsReady={() => setMapsReady(true)}
            />
          </Card>
        )}

        {/* Alerts */}
        {actionError && (
          <Card className="border-red-500/20 bg-red-500/5 p-3">
            <p className="text-sm text-red-400">{actionError}</p>
          </Card>
        )}

        {actionSuccess && (
          <Card className="border-green-500/20 bg-green-500/5 p-3">
            <p className="text-sm text-green-400">{actionSuccess}</p>
          </Card>
        )}

        {/* Routes List */}
        {routes.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-wiser-text">Available Routes</h3>
            {routes.map((route, index) => (
              <Card key={index} className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold text-wiser-neon">{route.duration}</p>
                    <p className="text-sm text-wiser-soft">{route.distance}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-wiser-soft">{getStepsSummary(route.steps)}</p>
                    <div className="mt-1 flex justify-end gap-1">
                      {Array.from(new Set(route.steps.map(s => s.type))).map(type => (
                        <span key={type} className="text-lg">
                          {getTransportIcon(type)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mb-3 space-y-2">
                  {route.steps.slice(0, 3).map((step, stepIndex) => (
                    <div key={stepIndex} className="flex items-center gap-2 text-xs text-wiser-soft">
                      <span>{getTransportIcon(step.type)}</span>
                      <span>{step.line ? `${step.line}: ` : ""}</span>
                      <span>{step.duration}</span>
                    </div>
                  ))}
                  {route.steps.length > 3 && (
                    <p className="text-xs text-wiser-soft">+{route.steps.length - 3} more steps</p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={() => handleSelectRoute(route)}
                  className="w-full"
                >
                  {selectedRoute === route ? "Selected ✓" : "Choose This Route"}
                </Button>
              </Card>
            ))}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <Card className="p-4">
            <div className="space-y-3">
              <div className="h-5 w-40 animate-pulse rounded bg-zinc-800" />
              <div className="h-4 w-64 animate-pulse rounded bg-zinc-800/80" />
              <div className="h-4 w-56 animate-pulse rounded bg-zinc-800/80" />
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
