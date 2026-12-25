import { apiClient } from "@/services/api/api-client";

/**
 * Maintenance request lifecycle statuses.
 * These values must match the backend enum.
 */
export type TenantMaintenanceStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

/**
 * Complete maintenance request returned by the backend.
 */
export interface TenantMaintenanceRequest {
  ticketId: string;
  subject: string;
  description: string;
  status: TenantMaintenanceStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payload required to create a maintenance request.
 */
export interface CreateMaintenanceRequestPayload {
  subject: string;
  description: string;
}

/**
 * Response returned after creating a request.
 */
export interface CreateMaintenanceRequestResponse {
  ticketId: string;
  status: TenantMaintenanceStatus;
}

/**
 * Tenant maintenance API operations.
 */
export const tenantMaintenanceService = {
  /**
   * Fetch all maintenance requests submitted
   * by the currently authenticated tenant.
   */
  async getMyRequests(): Promise<TenantMaintenanceRequest[]> {
    const response = await apiClient.get<TenantMaintenanceRequest[]>(
      "/maintenance-tickets/mine",
    );

    return response.data;
  },

  /**
   * Submit a new maintenance request.
   */
  async createRequest(
    payload: CreateMaintenanceRequestPayload,
  ): Promise<CreateMaintenanceRequestResponse> {
    const response = await apiClient.post<CreateMaintenanceRequestResponse>(
      "/maintenance-tickets",
      payload,
    );

    return response.data;
  },
};
