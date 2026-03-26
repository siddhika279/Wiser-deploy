"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";

type LatLng = { lat: number; lng: number };

type MapViewProps = {
  className?: string;
  origin?: LatLng | null;
  destination?: LatLng | null;
  onMapsReady?: () => void;
};

declare global {
  interface Window {
    google?: any;
  }
}

function loadGoogleMaps(apiKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.maps) return Promise.resolve();

  const existing = document.querySelector<HTMLScriptElement>("script[data-wiser-google-maps='true']");
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Maps")));
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.dataset.wiserGoogleMaps = "true";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });
}

export function MapView({ className, origin, destination, onMapsReady }: MapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any | null>(null);
  const directionsRendererRef = useRef<any | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const center = useMemo(() => {
    if (origin) return origin;
    return { lat: 26.9124, lng: 75.7873 };
  }, [origin]);

  useEffect(() => {
    if (!apiKey) {
      setStatus("error");
      return;
    }

    let cancelled = false;
    setStatus("loading");
    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled) return;
        if (!containerRef.current) return;

        if (!mapRef.current) {
          mapRef.current = new window.google.maps.Map(containerRef.current, {
            center,
            zoom: 12,
            disableDefaultUI: true,
            clickableIcons: false,
            styles: [
              { elementType: "geometry", stylers: [{ color: "#0b0f14" }] },
              { elementType: "labels.text.stroke", stylers: [{ color: "#0b0f14" }] },
              { elementType: "labels.text.fill", stylers: [{ color: "#7a8494" }] },
              { featureType: "road", elementType: "geometry", stylers: [{ color: "#1a2431" }] },
              { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#0b0f14" }] },
              { featureType: "water", elementType: "geometry", stylers: [{ color: "#06090d" }] },
              { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#6b7280" }] },
            ],
          });
        } else {
          mapRef.current.setCenter(center);
        }

        if (!directionsRendererRef.current) {
          directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
            suppressMarkers: false,
            polylineOptions: { strokeColor: "#34d399", strokeOpacity: 0.9, strokeWeight: 5 },
          });
          directionsRendererRef.current.setMap(mapRef.current);
        }

        setStatus("ready");
        onMapsReady?.();
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, center, onMapsReady]);

  useEffect(() => {
    if (status !== "ready") return;
    if (!window.google?.maps) return;
    if (!mapRef.current) return;
    if (!directionsRendererRef.current) return;

    const renderer = directionsRendererRef.current;

    if (!origin || !destination) {
      renderer.setDirections({ routes: [] });
      mapRef.current.setCenter(center);
      return;
    }

    const svc = new window.google.maps.DirectionsService();
    svc.route(
      {
        origin,
        destination,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result: any, dirStatus: string) => {
        if (dirStatus === "OK" && result) {
          renderer.setDirections(result);
        } else {
          renderer.setDirections({ routes: [] });
        }
      }
    );
  }, [center, destination, origin, status]);

  return (
    <div className={clsx("relative overflow-hidden rounded-2xl border border-wiser-neon/15", className)}>
      <div ref={containerRef} className="h-56 w-full bg-gradient-to-br from-emerald-500/10 to-lime-400/5" />
      {status === "loading" && (
        <div className="absolute inset-0 grid place-items-center bg-black/40">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-wiser-neon/30 border-t-wiser-neon" />
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-black/55 px-5">
          <p className="text-center text-sm text-wiser-soft">
            Map unavailable. Please ensure <span className="text-wiser-neon">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</span> is set.
          </p>
        </div>
      )}
    </div>
  );
}
