import { File, Paths } from "expo-file-system";

import { ENV } from "@/config/env";
import {
    getAccessToken,
    getSelectedPropertyId,
} from "@/services/storage/secure-storage";

import { apiClient } from "@/services/api/api-client";

/**
 * Rental agreement metadata returned by GET /tenants/me.
 *
 * Internal storage paths and storage keys are intentionally
 * excluded by the backend.
 */
export interface TenantRentalAgreement {
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

/**
 * Tenant profile returned by GET /tenants/me.
 */
export interface TenantProfile {
  _id: string;
  propertyId: string;
  tenantName: string;
  apartmentNumber: string;
  monthlyRent: number;
  rentalAgreement: TenantRentalAgreement | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Safely extracts a readable message from an API error response.
 */
const getDownloadErrorMessage = async (response: Response): Promise<string> => {
  try {
    const contentType = response.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body = (await response.json()) as {
        message?: string;
      };

      return body.message ?? "Unable to download the rental agreement.";
    }
  } catch {
    // Use the default message if the error response cannot be parsed.
  }

  if (response.status === 404) {
    return "The rental agreement could not be found.";
  }

  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (response.status === 403) {
    return "You do not have permission to access this agreement.";
  }

  return "Unable to download the rental agreement. Please try again.";
};

/**
 * Tenant profile and agreement operations.
 */
export const tenantProfileService = {
  /**
   * Fetch the authenticated tenant's profile.
   *
   * The API client automatically attaches:
   * - Authorization: Bearer JWT
   * - X-Property-Id
   */
  async getMyProfile(): Promise<TenantProfile> {
    const response = await apiClient.get<TenantProfile>("/tenants/me");

    return response.data;
  },

  /**
   * Download the authenticated tenant's rental agreement.
   *
   * This endpoint returns a binary PDF rather than a JSON response,
   * so we use fetch directly instead of the JSON-based apiClient.
   *
   * The downloaded file is stored temporarily in the app cache.
   */
  async downloadMyAgreement(): Promise<File> {
    // Retrieve the same credentials and property context used by apiClient.
    const [accessToken, propertyId] = await Promise.all([
      getAccessToken(),
      getSelectedPropertyId(),
    ]);

    if (!accessToken) {
      throw new Error("Your session has expired. Please log in again.");
    }

    if (!propertyId) {
      throw new Error(
        "Please select a property before downloading the agreement.",
      );
    }

    const response = await fetch(`${ENV.API_BASE_URL}/tenants/me/agreement`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Property-Id": propertyId,
      },
    });

    // The endpoint sends a binary attachment on success.
    if (!response.ok) {
      throw new Error(await getDownloadErrorMessage(response));
    }

    // Read the binary response into memory.
    const fileBytes = new Uint8Array(await response.arrayBuffer());

    if (fileBytes.length === 0) {
      throw new Error("The downloaded agreement file is empty.");
    }

    // Use a timestamp to avoid overwriting an earlier cached download.
    const file = new File(Paths.cache, `rental-agreement-${Date.now()}.pdf`);

    // Save the PDF bytes to the device cache.
    await file.write(fileBytes);

    return file;
  },
};
