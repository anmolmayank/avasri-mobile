export interface LoginCredentials {
  email: string;
  password: string;
}

export type MembershipRole = "owner" | "tenant";

export type MembershipStatus = "pending" | "active" | "revoked";

export interface UserMembership {
  membershipId: string;
  propertyId: string;
  propertyName: string;
  role: MembershipRole;
  status: MembershipStatus;
  tenantId?: string | null;
}

export interface AuthenticatedUser {
  _id: string;
  name: string;
  email: string;
  accountStatus: string;
  platformRole: string;
  memberships: UserMembership[];
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponseData {
  user: AuthenticatedUser;
  accessToken: string;
}

export type CurrentUserResponseData = AuthenticatedUser;
