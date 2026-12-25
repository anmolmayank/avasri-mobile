import { apiClient } from "@/services/api/api-client";

// ------------------------------------------------------
// Tenant Types
// ------------------------------------------------------

export interface OwnerDashboardTenant {
  _id: string;
  tenantName: string;
  apartmentNumber: string;
  monthlyRent: number;
  rentalAgreement: {
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateTenantPayload {
  tenantName: string;
  apartmentNumber: string;
  monthlyRent: number;
}

// ------------------------------------------------------
// Maintenance Ticket Types
// ------------------------------------------------------

export type MaintenanceTicketStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

export interface OwnerDashboardTicket {
  _id: string;
  tenantId: string;
  tenantName: string;
  apartmentNumber: string;
  subject: string;
  description: string;
  status: MaintenanceTicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateTicketStatusResponse {
  ticketId: string;
  status: MaintenanceTicketStatus;
  updatedAt: string;
}

// ------------------------------------------------------
// Dashboard Response Types
// ------------------------------------------------------

export interface OwnerDashboardData {
  tenants: OwnerDashboardTenant[];
  tickets: OwnerDashboardTicket[];
}

// ------------------------------------------------------
// Owner Dashboard Service
// ------------------------------------------------------

export const ownerDashboardService = {
  /**
   * Fetch all tenants belonging to the selected property.
   */
  async getTenants(): Promise<OwnerDashboardTenant[]> {
    const response = await apiClient.get<OwnerDashboardTenant[]>("/tenants");

    return response.data;
  },

  /**
   * Fetch a specific tenant.
   *
   * The current backend does not expose a dedicated
   * GET /tenants/:tenantId endpoint.
   * Therefore, we retrieve the tenant list and find
   * the requested tenant locally.
   */
  async getTenantById(tenantId: string): Promise<OwnerDashboardTenant> {
    const tenants = await this.getTenants();

    const tenant = tenants.find((item) => item._id === tenantId);

    if (!tenant) {
      throw new Error("Tenant not found.");
    }

    return tenant;
  },

  /**
   * Update tenant details.
   *
   * After updating, fetch the tenant again to return
   * the latest server-side data.
   */
  async updateTenant(
    tenantId: string,
    payload: UpdateTenantPayload,
  ): Promise<OwnerDashboardTenant> {
    await apiClient.patch(`/tenants/${tenantId}`, payload);

    return this.getTenantById(tenantId);
  },

  /**
   * Fetch all maintenance tickets for the selected property.
   * Owner authorization and property isolation are handled
   * by the backend.
   */
  async getMaintenanceTickets(): Promise<OwnerDashboardTicket[]> {
    const response = await apiClient.get<OwnerDashboardTicket[]>(
      "/maintenance-tickets",
    );

    return response.data;
  },

  /**
   * Update the status of a maintenance ticket.
   *
   * Available statuses:
   * open | in_progress | resolved | closed
   *
   * The backend validates the ticket against the selected
   * property and verifies the owner's authorization.
   */
  async updateMaintenanceTicketStatus(
    ticketId: string,
    status: MaintenanceTicketStatus,
  ): Promise<UpdateTicketStatusResponse> {
    const response = await apiClient.patch<UpdateTicketStatusResponse>(
      `/maintenance-tickets/${ticketId}/status`,
      { status },
    );

    return response.data;
  },

  /**
   * Fetch dashboard data in parallel.
   *
   * This avoids waiting for the tenant request to finish
   * before starting the maintenance ticket request.
   */
  async getDashboardData(): Promise<OwnerDashboardData> {
    const [tenants, tickets] = await Promise.all([
      this.getTenants(),
      this.getMaintenanceTickets(),
    ]);

    return {
      tenants,
      tickets,
    };
  },
};
