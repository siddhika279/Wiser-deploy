"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { MapView } from "@/components/map-view";
import { MapPin } from "lucide-react"; // NEW: Import location icon
import { PlaceInput } from "@/components/place-input";
import { useAuthContext } from "@/components/providers/auth-provider";
import { useRides } from "@/hooks/use-rides";
import { RideCard } from "@/components/rides/ride-card";
import { getGuestRideCount } from "@/services/ride-service";

type LatLng = { lat: number; lng: number };

export default function RidePage() {
  const router = useRouter();
  const { token, user, isReady, refreshUser } = useAuthContext();
  const { rides, isLoadingRides, refreshRides, postRide, requestJoin, requests, refreshIncomingRequests, isLoadingRequests, setRequestStatus } =
    useRides(token);

  const isDriver = Boolean(user?.isDriver);
  const [modeProvide, setModeProvide] = useState(isDriver);

  const isAuthenticated = Boolean(token);

  useEffect(() => {
    if (!isReady) return;
  }, [isReady]);

  useEffect(() => {
    if (!token) return;
    refreshUser().catch(() => {});
  }, [refreshUser, token]);

  useEffect(() => {
    if (!token) return;
    refreshRides().catch(() => {});
    refreshIncomingRequests().catch(() => {});
  }, [refreshIncomingRequests, refreshRides, token]);

  useEffect(() => {
    // Keep mode aligned with role if role becomes known after profile fetch
    setModeProvide(Boolean(user?.isDriver));
  }, [user?.isDriver]);

  function persistRideSearch() {
    if (typeof window === "undefined") return;
    const payload = {
      form,
      sourceCoords,
      destCoords,
    };
    localStorage.setItem("wiser_ride_search", JSON.stringify(payload));
  }

  function requireAuth(why: string) {
    setActionError("");
    setActionSuccess("");
    persistRideSearch();
    if (typeof window !== "undefined") {
      localStorage.setItem("wiser_auth_notice", why);
    }
    router.push("/login?returnTo=/ride");
  }

  const [form, setForm] = useState({
    sourceName: "",
    destName: "",
    date: "",
    time: "",
    price: "10",
    totalSeats: "1",
    sharePhone: false,
  });

  const [sourceCoords, setSourceCoords] = useState<LatLng | null>({ lat: 19.076, lng: 72.8777 });
  const [destCoords, setDestCoords] = useState<LatLng | null>({ lat: 19.1197, lng: 72.905 });
  const [mapsReady, setMapsReady] = useState(false);

  const departureIso = useMemo(() => {
    if (!form.date || !form.time) return "";
    const iso = new Date(`${form.date}T${form.time}`).toISOString();
    return iso;
  }, [form.date, form.time]);

  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [guestCount, setGuestCount] = useState<number | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [joiningId, setJoiningId] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isCheckingCount, setIsCheckingCount] = useState(false);

  const origin = useMemo(() => sourceCoords, [sourceCoords]);
  const destination = useMemo(() => destCoords, [destCoords]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("wiser_ride_search");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.form) setForm((p) => ({ ...p, ...parsed.form }));
      if (parsed?.sourceCoords) setSourceCoords(parsed.sourceCoords);
      if (parsed?.destCoords) setDestCoords(parsed.destCoords);
    } catch {
    } finally {
      localStorage.removeItem("wiser_ride_search");
    }
  }, []);

  async function handleGuestCheck() {
    setActionError("");
    setActionSuccess("");
    setIsCheckingCount(true);
    try {
      const res = await getGuestRideCount(
        origin && destination
          ? {
              sourceLat: origin.lat,
              sourceLng: origin.lng,
              destLat: destination.lat,
              destLng: destination.lng,
            }
          : undefined
      );
      setGuestCount(res.count);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Unable to check availability");
    } finally {
      setIsCheckingCount(false);
    }
  }

  async function setCurrentLocation() {
    setActionError("");
    setActionSuccess("");
    if (typeof window === "undefined" || !navigator.geolocation) {
      setActionError("Geolocation is not available on this device.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setForm((p) => ({
          ...p,
          sourceName: p.sourceName || "Current Location",
        }));
        setSourceCoords(next);
        setIsLocating(false);
      },
      () => {
        setActionError("Unable to fetch current location. Please allow location permission.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleCreateRide() {
    setActionError("");
    setActionSuccess("");

    if (!isAuthenticated) {
      requireAuth("Login required to provide a ride");
      return;
    }
    if (!departureIso) {
      setActionError("Please select date and time.");
      return;
    }
    if (!form.sourceName.trim() || !form.destName.trim()) {
      setActionError("Please enter both source and destination.");
      return;
    }
    if (!sourceCoords || !destCoords) {
      setActionError("Please pick source and destination from suggestions so we can fetch coordinates.");
      return;
    }
    setIsPosting(true);
    try {
      await postRide({
        sourceName: form.sourceName,
        sourceLat: sourceCoords.lat,
        sourceLng: sourceCoords.lng,
        destName: form.destName,
        destLat: destCoords.lat,
        destLng: destCoords.lng,
        departureTime: departureIso,
        price: Number(form.price),
        totalSeats: Number(form.totalSeats),
      });
      await refreshRides();
      setActionError("");
      setActionSuccess("Ride posted successfully.");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Unable to create ride");
    } finally {
      setIsPosting(false);
    }
  }

  async function handleJoinRide(rideId?: number) {
    if (!rideId) return;
    setActionError("");
    setActionSuccess("");

    if (!isAuthenticated) {
      requireAuth("Login required to request a ride");
      return;
    }
    setJoiningId(rideId);
    try {
      await requestJoin({ id: rideId });
      await refreshIncomingRequests();
      setActionSuccess("Request sent to the provider.");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Unable to request ride");
    } finally {
      setJoiningId(null);
    }
  }

  async function handleDecision(ridePassengerId: number, status: "ACCEPTED" | "REJECTED") {
    setActionError("");
    setActionSuccess("");
    try {
      await setRequestStatus({ id: ridePassengerId, status });
      await refreshIncomingRequests();
      setActionSuccess(status === "ACCEPTED" ? "Request accepted." : "Request rejected.");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Unable to update request");
    }
  }

  return (
    <AppShell title="Ride" subtitle={isDriver ? "Provide rides & manage requests" : "Find and request carpools"}>
      <div className="space-y-4">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xl font-semibold tracking-tight text-wiser-text">Where to?</p>
              <p className="mt-1 text-xs text-wiser-soft">Plan your route and choose a carpool mode.</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <PlaceInput
                label="Source"
                value={form.sourceName}
                onChangeText={(value) => setForm((p) => ({ ...p, sourceName: value }))}
                placeholder="Current Location or Search..."
                onPickPlace={({ description, location }) => {
                  setForm((p) => ({ ...p, sourceName: description }));
                  setSourceCoords(location);
                }}
                disabled={!mapsReady}
              />
              <button
                type="button"
                onClick={setCurrentLocation}
                className="absolute right-2 top-[30px] flex items-center gap-1 rounded-lg bg-wiser-neon/15 px-3 py-1.5 text-xs font-semibold text-wiser-neon transition hover:bg-wiser-neon/20"
                disabled={isLocating}
                title="Use current location"
              >
                <MapPin size={12} />
                {isLocating ? "Locating..." : "Use Current Location"}
              </button>
            </div>

            <PlaceInput
              label="Destination"
              value={form.destName}
              onChangeText={(value) => setForm((p) => ({ ...p, destName: value }))}
              placeholder="Destination"
              onPickPlace={({ description, location }) => {
                setForm((p) => ({ ...p, destName: description }));
                setDestCoords(location);
              }}
              disabled={!mapsReady}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Date"
                type="date"
                value={form.date}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setForm((p) => ({ ...p, date: e.target.value }))
                }
              />
              <Input
                label="Time"
                type="time"
                value={form.time}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setForm((p) => ({ ...p, time: e.target.value }))
                }
              />
            </div>
          </div>
        </Card>

        <MapView origin={origin} destination={destination} onMapsReady={() => setMapsReady(true)} />

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) return requireAuth("Login required to provide a ride");
              setModeProvide(true);
            }}
            className={`h-16 rounded-2xl border px-4 text-left text-sm font-semibold transition ${
              modeProvide
                ? "border-wiser-neon/35 bg-wiser-neon/10 text-wiser-neon"
                : "border-wiser-neon/15 bg-white/5 text-wiser-text hover:bg-white/10"
            }`}
          >
            Provide Ride
          </button>
          <button
            type="button"
            onClick={() => setModeProvide(false)}
            className={`h-16 rounded-2xl border px-4 text-left text-sm font-semibold transition ${
              !modeProvide
                ? "border-wiser-neon/35 bg-wiser-neon/10 text-wiser-neon"
                : "border-wiser-neon/15 bg-white/5 text-wiser-text hover:bg-white/10"
            }`}
          >
            Find Carpool
          </button>
        </div>

        {(actionError || actionSuccess) && (
          <Card className="space-y-2">
            {actionError && (
              <p className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {actionError}
              </p>
            )}
            {actionSuccess && (
              <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                {actionSuccess}
              </p>
            )}
          </Card>
        )}

        {modeProvide ? (
          <Card className="space-y-4">
            <p className="text-sm font-semibold text-wiser-text">Ride details</p>
            <div className="grid grid-cols-2 gap-2">
              <Input label="Price" type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
              <Input
                label="Available Seats (1-3)"
                type="number"
                min={1}
                max={3}
                value={form.totalSeats}
                onChange={(e) => setForm((p) => ({ ...p, totalSeats: e.target.value }))}
              />
            </div>

            <ToggleSwitch
              checked={form.sharePhone}
              onChange={(sharePhone: boolean) => setForm((p) => ({ ...p, sharePhone }))}
              label="Allow riders to view my phone number?"
            />
            <p className="text-xs text-wiser-soft">
              Note: phone visibility is UI-only for now; backend doesn’t currently accept this field.
            </p>

            <Button type="button" onClick={handleCreateRide} isLoading={isPosting}>
              Post Ride
            </Button>
          </Card>
        ) : (
          <>
            <Card className="space-y-3">
              <p className="text-sm font-semibold text-wiser-text">Available rides</p>
              
              {!isAuthenticated && (
                <p className="text-sm text-wiser-soft">
                  Login to view ride details. We'll show full provider info only after you sign in.
                </p>
              )}
            </Card>

            {!isAuthenticated ? (
              <Card>
                <p className="text-sm text-wiser-soft">Search is available without login.</p>
                <p className="mt-1 text-sm text-wiser-text">
                  Car pools available: <span className="text-wiser-neon">{guestCount == null ? "—" : guestCount}</span>
                </p>
                <Button type="button" onClick={handleGuestCheck} isLoading={isCheckingCount} className="mt-3">
                  Check availability
                </Button>
              </Card>
            ) : isLoadingRides ? (
              <Card>
                <div className="h-5 w-40 animate-pulse rounded bg-zinc-800" />
                <div className="mt-3 h-4 w-64 animate-pulse rounded bg-zinc-800/80" />
              </Card>
            ) : rides.length === 0 ? (
              <Card>
                <p className="text-sm text-wiser-soft">No rides found. Try refreshing or changing coordinates.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {rides.map((r) => (
                  <RideCard
                    key={(r.id ?? `${r.sourceLat}-${r.destLat}-${String(r.departureTime)}`) as any}
                    ride={r}
                    onRequestJoin={() => handleJoinRide(r.id)}
                    isRequesting={joiningId === r.id}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Driver incoming requests */}
        {isDriver && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-wiser-text">Incoming requests</p>
              <button
                className="text-xs font-medium text-wiser-neon hover:underline"
                onClick={() => refreshIncomingRequests()}
                type="button"
              >
                Refresh
              </button>
            </div>

            {isLoadingRequests ? (
              <div className="h-10 animate-pulse rounded bg-zinc-800/80" />
            ) : !requests || requests.length === 0 ? (
              <p className="text-sm text-wiser-soft">No incoming requests right now.</p>
            ) : (
              <div className="space-y-3">
                {requests.map((rideReq) => (
                  <div key={rideReq.id} className="rounded-2xl border border-wiser-neon/15 bg-white/5 p-4">
                    <p className="text-sm font-semibold text-wiser-text">
                      {rideReq.sourceName} → {rideReq.destName}
                    </p>
                    <p className="mt-1 text-xs text-wiser-soft">
                      {new Date(rideReq.departureTime).toLocaleString()}
                    </p>

                    <div className="mt-3 space-y-2">
                      {rideReq.ridePassengers.map((rp) => (
                        <div
                          key={rp.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-zinc-700/60 bg-black/40 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm text-wiser-text">{rp.passenger.name}</p>
                            <p className="text-xs text-wiser-soft">
                              Points: {rp.passenger.points} • Phone: {rp.passenger.phone || "—"}
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() => handleDecision(rp.id, "ACCEPTED")}
                              className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(rp.id, "REJECTED")}
                              className="rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
