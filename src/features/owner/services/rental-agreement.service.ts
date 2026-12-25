import { File, Paths, UploadType } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { ENV } from "../../../config/env";
import { apiClient } from "../../../services/api/api-client";
import {
  getAccessToken,
  getSelectedPropertyId,
} from "../../../services/storage/secure-storage";

const MAX_AGREEMENT_SIZE = 10 * 1024 * 1024;
const PDF_MIME_TYPE = "application/pdf";

/**
 * Uploads or replaces a tenant's rental agreement.
 *
 * Backend contract:
 * POST /tenants/:tenantId/agreement
 * Multipart field: agreement
 */
async function uploadAgreement(
  tenantId: string,
  fileUri: string,
  fileName: string,
  fileSize?: number | null,
  mimeType?: string | null,
  onProgress?: (percentage: number) => void,
): Promise<void> {
  // Validate the file before uploading.
  if (!fileName.toLowerCase().endsWith(".pdf")) {
    throw new Error("Please select a PDF document.");
  }

  if (mimeType && mimeType !== PDF_MIME_TYPE) {
    throw new Error("The rental agreement must be a PDF document.");
  }

  if (fileSize != null && fileSize > MAX_AGREEMENT_SIZE) {
    throw new Error("The maximum allowed file size is 10 MB.");
  }

  const [accessToken, propertyId] = await Promise.all([
    getAccessToken(),
    getSelectedPropertyId(),
  ]);

  if (!accessToken) {
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!propertyId) {
    throw new Error("Please select a property before uploading an agreement.");
  }

  // File references the local PDF selected through DocumentPicker.
  const file = new File(fileUri);

  const uploadUrl = `${ENV.API_BASE_URL}/tenants/${encodeURIComponent(
    tenantId,
  )}/agreement`;

  const result = await file.upload(uploadUrl, {
    uploadType: UploadType.MULTIPART,
    fieldName: "agreement",
    mimeType: PDF_MIME_TYPE,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Property-Id": propertyId,
    },
    onProgress: ({ bytesSent, totalBytes }) => {
      if (totalBytes > 0) {
        onProgress?.(Math.min(100, Math.round((bytesSent / totalBytes) * 100)));
      }
    },
  });

  // File.upload resolves even when the server returns an HTTP error.
  // Therefore, explicitly inspect the response status.
  let responseBody: {
    success?: boolean;
    message?: string;
  } = {};

  try {
    responseBody = JSON.parse(result.body);
  } catch {
    // Keep the fallback error message for non-JSON responses.
  }

  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      responseBody.message || "Unable to upload the rental agreement.",
    );
  }

  if (responseBody.success === false) {
    throw new Error(
      responseBody.message || "Unable to upload the rental agreement.",
    );
  }
}

/**
 * Deletes the rental agreement associated with a tenant.
 *
 * This endpoint returns the standard JSON API response,
 * so the shared apiClient can be used.
 */
async function deleteAgreement(tenantId: string): Promise<void> {
  const response = await apiClient.delete(
    `/tenants/${encodeURIComponent(tenantId)}/agreement`,
  );

  if (!response.success) {
    throw new Error("Unable to delete the rental agreement.");
  }
}

/**
 * Downloads the agreement using authenticated binary access,
 * stores it temporarily in the app cache, and opens the PDF.
 *
 * This intentionally uses fetch instead of apiClient because
 * the backend returns a binary PDF rather than JSON.
 */
async function downloadAndPreviewAgreement(tenantId: string): Promise<void> {
  const [accessToken, propertyId] = await Promise.all([
    getAccessToken(),
    getSelectedPropertyId(),
  ]);

  if (!accessToken) {
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!propertyId) {
    throw new Error("Please select a property before opening the agreement.");
  }

  const downloadUrl = `${ENV.API_BASE_URL}/tenants/${encodeURIComponent(
    tenantId,
  )}/agreement`;

  const response = await fetch(downloadUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "X-Property-Id": propertyId,
      Accept: PDF_MIME_TYPE,
    },
  });

  if (!response.ok) {
    let message = "Unable to download the rental agreement.";

    try {
      const errorBody = await response.json();

      if (typeof errorBody.message === "string") {
        message = errorBody.message;
      }
    } catch {
      // Use the fallback message for non-JSON responses.
    }

    throw new Error(message);
  }

  // Use a sanitized tenant ID to create a predictable cache filename.
  const safeTenantId = tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");

  const file = new File(Paths.cache, `avasri-agreement-${safeTenantId}.pdf`);

  // Remove an older cached copy before writing the latest PDF.
  if (file.exists) {
    file.delete();
  }

  const pdfBytes = await response.arrayBuffer();

  await file.write(pdfBytes);

  // Check whether the device supports native PDF preview.
  const canPreview = await File.canPreview(file, {
    mimeType: PDF_MIME_TYPE,
  });

  if (canPreview) {
    try {
      await file.preview({
        title: "Rental Agreement",
        mimeType: PDF_MIME_TYPE,
      });
      return;
    } catch {
      // Continue to the sharing fallback if native preview fails.
    }
  }

  // Fallback: allow the user to open/share the downloaded PDF.
  const sharingAvailable = await Sharing.isAvailableAsync();

  if (sharingAvailable) {
    await Sharing.shareAsync(file.uri, {
      mimeType: PDF_MIME_TYPE,
      dialogTitle: "Open Rental Agreement",
    });
    return;
  }

  throw new Error(
    "The PDF was downloaded, but no compatible document viewer is available.",
  );
}

export const rentalAgreementService = {
  uploadAgreement,
  deleteAgreement,
  downloadAndPreviewAgreement,
};
