export type Gender = "Male" | "Female";

export type UserProfile = {
  name: string;
  email: string;
  phone?: string;
  gender?: Gender;
  isDriver: boolean;
  carbonSavedKg?: number;
  carbonSaved?: number; // NEW: Carbon saved from public transport (from backend)
};

export type SignupPayload = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  gender?: Gender;
  isDriver: boolean;
};
