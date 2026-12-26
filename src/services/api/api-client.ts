import { ENV } from "@/config/env";
import {
  getAccessToken,
  getSelectedPropertyId,
} from "../storage/secure-storage";
import { ApiError } from "./api-error";

/**
 * Standard response envelope returned by Avasri API.
 *
 * Example:
 * {
 *   success: true,
 *   message: "Login successful.",
 *   data: { ... },
 *   meta: {}
 * }
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

/**
 * Additional options supported by our API client.
 */
type ApiRequestOptions = Omit<RequestInit, "headers"> & {
  headers?: HeadersInit;
  propertyId?: string;
  skipAuth?: boolean;
};

/**
 * Reusable API request function.
 *
 * Responsibilities:
 * 1. Validate API configuration.
 * 2. Build the complete API URL.
 * 3. Attach JWT when available.
 * 4. Attach property context when provided.
 * 5. Parse the standard API response.
 * 6. Normalize backend errors.
 */
async function request<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<T>> {
  const {
    headers: customHeaders,
    propertyId,
    skipAuth = false,
    ...fetchOptions
  } = options;

  // Validate API configuration before making a request.
  // This allows the application to build without a backend URL,
  // but prevents API requests from using an invalid URL.
  if (!ENV.API_BASE_URL) {
    throw new Error(
      "API configuration is missing. Please configure EXPO_PUBLIC_API_URL.",
    );
  }

  const headers = new Headers(customHeaders);

  // JSON is the default content type for our API requests.
  if (!headers.has("Content-Type") && fetchOptions.body) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  // Attach JWT automatically for authenticated requests.
  if (!skipAuth) {
    const token = await getAccessToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  /**
   * Attach property context.
   *
   * An explicitly supplied propertyId takes priority.
   * Otherwise, use the currently selected property.
   */
  const activePropertyId =
    propertyId ?? (skipAuth ? null : await getSelectedPropertyId());

  if (activePropertyId) {
    headers.set("X-Property-Id", activePropertyId);
  }

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const response = await fetch(`${ENV.API_BASE_URL}${normalizedEndpoint}`, {
    ...fetchOptions,
    headers,
  });

  // Handle responses without a body.
  if (response.status === 204) {
    return {
      success: true,
      message: "Request successful.",
      data: undefined as T,
    };
  }

  // Parse the backend response.
  let responseData: unknown;

  try {
    responseData = await response.json();
  } catch {
    throw new ApiError(
      "Unable to process the server response.",
      response.status,
    );
  }

  // Convert unsuccessful HTTP responses into ApiError.
  if (!response.ok) {
    const errorMessage =
      typeof responseData === "object" &&
      responseData !== null &&
      "message" in responseData &&
      typeof responseData.message === "string"
        ? responseData.message
        : "Something went wrong. Please try again.";

    throw new ApiError(errorMessage, response.status, responseData);
  }

  return responseData as ApiResponse<T>;
}

/**
 * Public API methods.
 */
export const apiClient = {
  get<T>(endpoint: string, options?: ApiRequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: "GET",
    });
  },

  post<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  put<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  patch<T>(endpoint: string, body?: unknown, options?: ApiRequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  },

  delete<T>(endpoint: string, options?: ApiRequestOptions) {
    return request<T>(endpoint, {
      ...options,
      method: "DELETE",
    });
  },
};
