import type { SignupPayload, UserProfile } from "@/types/user";
import { apiRequest } from "@/services/api";

type SignupResponse = {
  email: string;
  name: string;
  phone?: string;
  isDriver?: boolean;
};

type LoginResponse = {
  message: string;
  token: string;
};

type ProfileResponse = {
  user: {
    email: string;
    name: string;
    phone?: string;
    isDriver?: boolean;
    gender?: UserProfile["gender"];
    carbonSaved?: number; // NEW: Carbon saved from public transport
  };
};

export async function signupUser(payload: SignupPayload): Promise<SignupResponse> {
  return apiRequest<SignupResponse>("/api/users/signup", {
    method: "POST",
    body: {
      userEmail: payload.email,
      userName: payload.name,
      userPassword: payload.password,
      userIsDriver: payload.isDriver,
      userPhone: payload.phone,
      userGender: payload.gender,
    },
  });
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/api/users/login", {
    method: "POST",
    body: {
      userEmail: email,
      userPassword: password,
    },
  });
}

export async function fetchProfile(token: string): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>("/api/users/profile", {
    method: "GET",
    token,
  });
}

export function mergeProfileData(
  formData: SignupPayload,
  signupData: SignupResponse,
  profileData?: ProfileResponse
): UserProfile {
  return {
    name: profileData?.user.name || signupData.name || formData.name,
    email: profileData?.user.email || signupData.email || formData.email,
    phone: formData.phone || profileData?.user.phone || signupData.phone,
    gender: formData.gender,
    isDriver: Boolean(signupData.isDriver ?? formData.isDriver),
    carbonSavedKg: 32.4,
  };
}
