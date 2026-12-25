/**
 * Centralized environment configuration.
 *
 * Expo exposes variables prefixed with EXPO_PUBLIC_
 * to application JavaScript at build time.
 */

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiBaseUrl) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is missing. Please configure it in your .env file.",
  );
}

export const ENV = {
  API_BASE_URL: apiBaseUrl.replace(/\/+$/, ""),
} as const;
