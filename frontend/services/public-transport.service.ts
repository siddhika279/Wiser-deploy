import { apiRequest } from "@/services/api";

export type TransportStep = {
  type: "bus" | "metro" | "train" | "walk";
  line: string;
  from: string;
  to: string;
  duration: string;
  distance: string;
};

export type PublicTransportRoute = {
  duration: string;
  distance: string;
  steps: TransportStep[];
  distanceKm: number; // For carbon calculation
};

export type PublicTransportResponse = {
  routes: PublicTransportRoute[];
};

export type CarbonSaveResponse = {
  message: string;
  carbonSaved: number;
  totalCarbonSaved: number;
};

export async function fetchPublicTransportRoutes(
  source: string,
  destination: string,
  date: string,
  time: string
) {
  return apiRequest<PublicTransportResponse>("/api/public-transport/routes", {
    method: "POST",
    body: {
      source,
      destination,
      date,
      time,
    },
  });
}

export async function saveCarbonSavings(token: string, distanceKm: number) {
  return apiRequest<CarbonSaveResponse>("/api/public-transport/carbon/save", {
    method: "POST",
    token,
    body: {
      distance: distanceKm,
    },
  });
}
