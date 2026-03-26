"use client";

import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";

type LatLng = { lat: number; lng: number };

type PlaceInputProps = {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (value: string) => void;
  onPickPlace: (payload: { description: string; location: LatLng }) => void;
  disabled?: boolean;
};

declare global {
  interface Window {
    google?: any;
  }
}

export function PlaceInput({
  label,
  value,
  placeholder,
  onChangeText,
  onPickPlace,
  disabled,
}: PlaceInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const acRef = useRef<any | null>(null);

  useEffect(() => {
    if (disabled) return;
    if (!inputRef.current) return;
    if (!window.google?.maps?.places) return;
    if (acRef.current) return;

    acRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
      fields: ["formatted_address", "geometry", "name"],
      types: ["geocode"],
    });

    acRef.current.addListener("place_changed", () => {
      const place = acRef.current.getPlace();
      const loc = place?.geometry?.location;
      const lat = typeof loc?.lat === "function" ? loc.lat() : undefined;
      const lng = typeof loc?.lng === "function" ? loc.lng() : undefined;
      if (typeof lat !== "number" || typeof lng !== "number") return;

      const description = place.formatted_address || place.name || value;
      onChangeText(description);
      onPickPlace({ description, location: { lat, lng } });
    });
  }, [disabled, onChangeText, onPickPlace, value]);

  return (
    <Input
      ref={inputRef}
      label={label}
      value={value}
      onChange={(e) => onChangeText(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      autoComplete="off"
    />
  );
}
