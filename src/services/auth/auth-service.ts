import { apiClient } from "@/services/api/api-client";
import { ApiError } from "@/services/api/api-error";
import {
  getAccessToken,
  removeAccessToken,
  removeSelectedPropertyId,
  saveAccessToken,
} from "@/services/storage/secure-storage";

import type {
  AuthenticatedUser,
  CurrentUserResponseData,
  LoginCredentials,
  LoginResponseData,
} from "../../features/auth/types/auth.types";

/**
 * Authenticate an Owner or Tenant.
 *
 * API: POST /api/v1/auth/login
 */
async function login(
  credentials: LoginCredentials,
): Promise<AuthenticatedUser> {
  const response = await apiClient.post<LoginResponseData>(
    "/auth/login",
    credentials,
    { skipAuth: true },
  );

  if (!response.success || !response.data?.accessToken) {
    throw new ApiError(
      response.message || "Unable to authenticate.",
      401,
      response,
    );
  }

  // Clear the previous account's property selection.
  await removeSelectedPropertyId();

  // Save the newly issued JWT securely.
  await saveAccessToken(response.data.accessToken);

  return response.data.user;
}

/**
 * Retrieve the currently authenticated user.
 *
 * API: GET /api/v1/auth/me
 */
async function getCurrentUser(): Promise<AuthenticatedUser> {
  const token = await getAccessToken();

  if (!token) {
    throw new ApiError("No active session found.", 401);
  }

  const response = await apiClient.get<CurrentUserResponseData>("/auth/me");

  if (!response.success) {
    throw new ApiError(
      response.message || "Unable to retrieve user session.",
      401,
      response,
    );
  }

  return response.data;
}

/**
 * Clear the local authentication session.
 */
async function logout(): Promise<void> {
  await Promise.all([removeAccessToken(), removeSelectedPropertyId()]);
}

export const authService = {
  login,
  getCurrentUser,
  logout,
};
