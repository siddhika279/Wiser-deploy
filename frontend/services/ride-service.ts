import { apiRequest } from "@/services/api";

export type RideDriver = {
  name: string;
  email: string;
};

export type Ride = {
  id?: number;
  sourceName: string;
  sourceLat: number;
  sourceLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  departureTime: string | Date;
  price: number;
  totalSeats: number;
  seatsRemaining: number;
  status: "OPEN" | "FULL" | "CANCELLED" | "COMPLETED";
  driver?: RideDriver;
};

export type AvailableRidesResponse = {
  availableRides: Array<Ride & { driver: RideDriver }>;
};

export type GuestRideCountResponse = {
  count: number;
};

export type CreateRidePayload = {
  sourceName: string;
  sourceLat: number;
  sourceLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  departureTime: string; // ISO string
  price: number;
  totalSeats: number; // 1..3
};

export type JoinRidePayload = {
  id: number;
  pickupLat?: number;
  pickupLng?: number;
};

export type IncomingRequestsResponse = {
  rideRequests?: Array<{
    id: number;
    sourceName: string;
    destName: string;
    departureTime: string;
    ridePassengers: Array<{
      id: number; // ridePassenger id
      status: "REQUESTED";
      passenger: {
        id: number;
        name: string;
        phone?: string;
        points: number;
      };
    }>;
  }>;
  message?: string;
};

export async function createRide(token: string, payload: CreateRidePayload) {
  return apiRequest<Ride>("/api/rides/allrides", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function getAvailableRides(
  token: string,
  query?: { sourceLat?: number; sourceLng?: number; destLat?: number; destLng?: number }
) {
  const qs = new URLSearchParams();
  if (query?.sourceLat != null) qs.set("sourceLat", String(query.sourceLat));
  if (query?.sourceLng != null) qs.set("sourceLng", String(query.sourceLng));
  if (query?.destLat != null) qs.set("destLat", String(query.destLat));
  if (query?.destLng != null) qs.set("destLng", String(query.destLng));

  const url = qs.toString() ? `/api/rides/allrides?${qs.toString()}` : "/api/rides/allrides";
  return apiRequest<AvailableRidesResponse>(url, { method: "GET", token });
}

export async function getGuestRideCount(query?: { sourceLat?: number; sourceLng?: number; destLat?: number; destLng?: number }) {
  const qs = new URLSearchParams();
  if (query?.sourceLat != null) qs.set("sourceLat", String(query.sourceLat));
  if (query?.sourceLng != null) qs.set("sourceLng", String(query.sourceLng));
  if (query?.destLat != null) qs.set("destLat", String(query.destLat));
  if (query?.destLng != null) qs.set("destLng", String(query.destLng));
  const url = qs.toString() ? `/api/rides/guest/count?${qs.toString()}` : "/api/rides/guest/count";
  return apiRequest<GuestRideCountResponse>(url, { method: "GET" });
}

export async function requestToJoinRide(token: string, payload: JoinRidePayload) {
  return apiRequest<{ message: string }>("/api/rides/requests/joinride", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function getIncomingRequests(token: string) {
  return apiRequest<IncomingRequestsResponse>("/api/rides/requests/incoming", {
    method: "GET",
    token,
  });
}

export async function updateRequestStatus(
  token: string,
  payload: { id: number; status: "ACCEPTED" | "REJECTED" }
) {
  return apiRequest<{ message: string }>("/api/rides/requests/update", {
    method: "PATCH",
    token,
    body: payload,
  });
}

