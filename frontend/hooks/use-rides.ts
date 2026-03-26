"use client";

import { useCallback, useState } from "react";
import type { Ride } from "@/services/ride-service";
import { createRide, getAvailableRides, getIncomingRequests, requestToJoinRide, updateRequestStatus } from "@/services/ride-service";

export function useRides(token: string | null) {
  const [rides, setRides] = useState<Ride[]>([]);
  const [isLoadingRides, setIsLoadingRides] = useState(false);
  const [requests, setRequests] = useState<Awaited<ReturnType<typeof getIncomingRequests>>["rideRequests"]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);

  const refreshRides = useCallback(
    async (query?: { sourceLat?: number; sourceLng?: number; destLat?: number; destLng?: number }) => {
      if (!token) return;
      setIsLoadingRides(true);
      try {
        const res = await getAvailableRides(token, query);
        setRides(res.availableRides);
      } finally {
        setIsLoadingRides(false);
      }
    },
    [token]
  );

  const postRide = useCallback(
    async (payload: Parameters<typeof createRide>[1]) => {
      if (!token) throw new Error("Not authenticated");
      return createRide(token, payload);
    },
    [token]
  );

  const requestJoin = useCallback(
    async (payload: Parameters<typeof requestToJoinRide>[1]) => {
      if (!token) throw new Error("Not authenticated");
      return requestToJoinRide(token, payload);
    },
    [token]
  );

  const refreshIncomingRequests = useCallback(async () => {
    if (!token) return;
    setIsLoadingRequests(true);
    try {
      const res = await getIncomingRequests(token);
      setRequests(res.rideRequests || []);
    } finally {
      setIsLoadingRequests(false);
    }
  }, [token]);

  const setRequestStatus = useCallback(
    async (payload: { id: number; status: "ACCEPTED" | "REJECTED" }) => {
      if (!token) throw new Error("Not authenticated");
      return updateRequestStatus(token, payload);
    },
    [token]
  );

  return {
    rides,
    isLoadingRides,
    refreshRides,
    postRide,
    requestJoin,
    requests,
    isLoadingRequests,
    refreshIncomingRequests,
    setRequestStatus,
  };
}

