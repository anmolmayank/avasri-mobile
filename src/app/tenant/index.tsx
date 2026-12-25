import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";
import {
  tenantMaintenanceService,
  type TenantMaintenanceRequest,
  type TenantMaintenanceStatus,
} from "@/features/tenant/services/maintenance.service";
import {
  tenantProfileService,
  type TenantProfile,
} from "@/features/tenant/services/tenant-profile.service";

// Display configuration for maintenance request statuses.
const STATUS_CONFIG: Record<
  TenantMaintenanceStatus,
  { label: string; background: string; color: string }
> = {
  open: {
    label: "Open",
    background: "#FFF2D9",
    color: "#946200",
  },
  in_progress: {
    label: "In Progress",
    background: "#E8F0FF",
    color: "#315DAB",
  },
  resolved: {
    label: "Resolved",
    background: "#E4F4E9",
    color: "#1F7A4C",
  },
  closed: {
    label: "Closed",
    background: "#E7EEE5",
    color: "#59665F",
  },
};

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date: string): string => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function TenantHomeScreen() {
  const router = useRouter();
  const { user, selectedMembership } = useAuth();

  const [profile, setProfile] = useState<TenantProfile | null>(null);
  const [requests, setRequests] = useState<TenantMaintenanceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Loads tenant profile and maintenance requests in parallel.
   * Both endpoints already exist in the Avasri backend.
   */
  const loadDashboard = useCallback(async () => {
    try {
      setError(null);

      const [profileData, requestData] = await Promise.all([
        tenantProfileService.getMyProfile(),
        tenantMaintenanceService.getMyRequests(),
      ]);

      setProfile(profileData);
      setRequests(requestData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your dashboard. Please try again.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Load dashboard data when the screen is first mounted.
  useEffect(() => {
    let isActive = true;

    const initializeDashboard = async () => {
      // Defer the initial request until after the effect completes.
      await Promise.resolve();

      if (isActive) {
        await loadDashboard();
      }
    };

    void initializeDashboard();

    return () => {
      isActive = false;
    };
  }, [loadDashboard]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void loadDashboard();
  }, [loadDashboard]);

  // Calculate maintenance statistics from the existing request list.
  const requestSummary = useMemo(() => {
    return {
      total: requests.length,
      open: requests.filter((item) => item.status === "open").length,
      inProgress: requests.filter((item) => item.status === "in_progress")
        .length,
      resolved: requests.filter(
        (item) => item.status === "resolved" || item.status === "closed",
      ).length,
    };
  }, [requests]);

  // Show the latest three requests, newest first.
  const recentRequests = useMemo(() => {
    return [...requests]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 3);
  }, [requests]);

  const propertyName = selectedMembership?.propertyName ?? "Your Property";

  const tenantName = profile?.tenantName ?? user?.name ?? "Tenant";

  const renderRequestStatus = (status: TenantMaintenanceStatus) => {
    const config = STATUS_CONFIG[status];

    return (
      <View
        style={[styles.statusBadge, { backgroundColor: config.background }]}
      >
        <Text style={[styles.statusText, { color: config.color }]}>
          {config.label}
        </Text>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primaryLight} />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  if (error && !profile) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>Unable to load dashboard</Text>
        <Text style={styles.errorText}>{error}</Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            setIsLoading(true);
            void loadDashboard();
          }}
        >
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={Colors.primaryLight}
        />
      }
    >
      {/* Welcome section */}
      <View style={styles.welcomeSection}>
        <View>
          <Text style={styles.eyebrow}>TENANT WORKSPACE</Text>
          <Text style={styles.welcomeTitle}>Welcome home,</Text>
          <Text style={styles.tenantName}>{tenantName}</Text>
          <Text style={styles.welcomeSubtitle}>
            Here&apos;s an overview of your home.
          </Text>
        </View>
      </View>

      {/* Property overview */}
      <View style={styles.propertyCard}>
        <View style={styles.propertyHeader}>
          <View style={styles.propertyIcon}>
            <Text style={styles.propertyIconText}>⌂</Text>
          </View>

          <View style={styles.propertyDetails}>
            <Text style={styles.cardEyebrow}>YOUR PROPERTY</Text>
            <Text style={styles.propertyName}>{propertyName}</Text>
          </View>
        </View>

        <View style={styles.propertyDivider} />

        <View style={styles.propertyInfoRow}>
          <View style={styles.propertyInfoItem}>
            <Text style={styles.infoLabel}>Apartment</Text>
            <Text style={styles.infoValue}>
              {profile?.apartmentNumber ?? "N/A"}
            </Text>
          </View>

          <View style={styles.infoSeparator} />

          <View style={styles.propertyInfoItem}>
            <Text style={styles.infoLabel}>Monthly Rent</Text>
            <Text style={styles.infoValue}>
              {profile ? formatCurrency(profile.monthlyRent) : "N/A"}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.propertyAction}
          onPress={() => router.push("/tenant/my-home")}
          activeOpacity={0.7}
        >
          <Text style={styles.propertyActionText}>View My Home</Text>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Maintenance overview */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Maintenance overview</Text>
          <Text style={styles.sectionSubtitle}>
            Track your maintenance requests
          </Text>
        </View>

        <TouchableOpacity onPress={() => router.push("/tenant/requests")}>
          <Text style={styles.viewAllText}>View all</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{requestSummary.total}</Text>
          <Text style={styles.summaryLabel}>Total requests</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: "#946200" }]}>
            {requestSummary.open}
          </Text>
          <Text style={styles.summaryLabel}>Open</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: "#315DAB" }]}>
            {requestSummary.inProgress}
          </Text>
          <Text style={styles.summaryLabel}>In progress</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: "#1F7A4C" }]}>
            {requestSummary.resolved}
          </Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </View>
      </View>

      {/* Recent maintenance requests */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Recent requests</Text>
          <Text style={styles.sectionSubtitle}>
            Your latest maintenance activity
          </Text>
        </View>
      </View>

      {recentRequests.length > 0 ? (
        <View style={styles.requestsCard}>
          {recentRequests.map((request, index) => (
            <TouchableOpacity
              key={request.ticketId}
              style={[
                styles.requestItem,
                index === recentRequests.length - 1 && styles.lastRequestItem,
              ]}
              onPress={() => router.push("/tenant/requests")}
              activeOpacity={0.7}
            >
              <View style={styles.requestContent}>
                <Text style={styles.requestSubject} numberOfLines={1}>
                  {request.subject}
                </Text>

                <Text style={styles.requestDate}>
                  Submitted {formatDate(request.createdAt)}
                </Text>
              </View>

              {renderRequestStatus(request.status)}
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No maintenance requests</Text>
          <Text style={styles.emptyDescription}>
            You haven&apos;t submitted any maintenance requests yet.
          </Text>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push("/tenant/requests")}
          >
            <Text style={styles.secondaryButtonText}>Create a request</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Quick actions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.quickActionCard}
          onPress={() => router.push("/tenant/my-home")}
          activeOpacity={0.7}
        >
          <Text style={styles.quickActionIcon}>⌂</Text>
          <View style={styles.quickActionContent}>
            <Text style={styles.quickActionTitle}>My Property</Text>
            <Text style={styles.quickActionDescription}>
              Property and rental agreement details
            </Text>
          </View>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionCard}
          onPress={() => router.push("/tenant/requests")}
          activeOpacity={0.7}
        >
          <Text style={styles.quickActionIcon}>✎</Text>
          <View style={styles.quickActionContent}>
            <Text style={styles.quickActionTitle}>Maintenance requests</Text>
            <Text style={styles.quickActionDescription}>
              Raise and track service requests
            </Text>
          </View>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <Text style={styles.refreshError}>
          Some dashboard information could not be refreshed: {error}
        </Text>
      ) : null}

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    padding: Spacing.three,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.four,
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.three,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: Spacing.two,
  },
  errorText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: Spacing.four,
  },
  welcomeSection: {
    marginBottom: Spacing.four,
    paddingTop: Spacing.two,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
    color: Colors.primaryLight,
    marginBottom: Spacing.two,
  },
  welcomeTitle: {
    fontSize: 25,
    fontWeight: "600",
    color: Colors.textPrimary,
  },
  tenantName: {
    fontSize: 25,
    fontWeight: "700",
    color: Colors.primary,
    marginTop: 2,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.two,
  },
  propertyCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.large,
    padding: Spacing.four,
    marginBottom: Spacing.five,
  },
  propertyHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  propertyIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.medium,
    backgroundColor: "#FFFFFF1F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.three,
  },
  propertyIconText: {
    fontSize: 27,
    color: "#FFFFFF",
  },
  propertyDetails: {
    flex: 1,
  },
  cardEyebrow: {
    color: "#C5E1D0",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 4,
  },
  propertyName: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },
  propertyDivider: {
    height: 1,
    backgroundColor: "#FFFFFF30",
    marginVertical: Spacing.three,
  },
  propertyInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  propertyInfoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: "#C5E1D0",
    marginBottom: Spacing.one,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  infoSeparator: {
    width: 1,
    height: 34,
    backgroundColor: "#FFFFFF30",
    marginHorizontal: Spacing.three,
  },
  propertyAction: {
    marginTop: Spacing.four,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF18",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.small,
  },
  propertyActionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  actionArrow: {
    fontSize: 23,
    color: Colors.primaryLight,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primaryLight,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  summaryCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
  },
  summaryValue: {
    fontSize: 23,
    fontWeight: "700",
    color: Colors.primary,
  },
  summaryLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
  },
  requestsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.five,
  },
  requestItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.two,
  },
  lastRequestItem: {
    borderBottomWidth: 0,
  },
  requestContent: {
    flex: 1,
  },
  requestSubject: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textPrimary,
  },
  requestDate: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 5,
  },
  statusBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    borderRadius: Radius.small,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    padding: Spacing.four,
    alignItems: "center",
    marginBottom: Spacing.five,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  emptyDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  secondaryButton: {
    marginTop: Spacing.three,
    backgroundColor: Colors.surfaceSecondary,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.small,
  },
  secondaryButtonText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  quickActions: {
    gap: Spacing.two,
  },
  quickActionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    padding: Spacing.three,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.small,
    backgroundColor: Colors.surfaceSecondary,
    textAlign: "center",
    textAlignVertical: "center",
    overflow: "hidden",
    fontSize: 23,
    color: Colors.primary,
    marginRight: Spacing.three,
  },
  quickActionContent: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  quickActionDescription: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.medium,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  refreshError: {
    fontSize: 12,
    color: Colors.error,
    marginTop: Spacing.three,
  },
  bottomSpacing: {
    height: Spacing.four,
  },
});
