/**
 * Centralized environment configuration.
 *
 * Expo exposes EXPO_PUBLIC_* variables
 * to application JavaScript at build time.
 *
 * API configuration is optional during the build
 * so the mobile application can be bundled without
 * requiring a deployed backend.
 */

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const ENV = {
  API_BASE_URL: apiBaseUrl?.replace(/\/+$/, "") ?? "",
} as const;
