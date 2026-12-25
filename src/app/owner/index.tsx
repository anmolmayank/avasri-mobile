import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";
import {
  ownerDashboardService,
  type OwnerDashboardTenant,
  type OwnerDashboardTicket,
} from "@/features/owner/services/owner-dashboard.service";

import { ScreenContainer } from "@/components/layout/screen-container";

interface DashboardData {
  tenants: OwnerDashboardTenant[];
  tickets: OwnerDashboardTicket[];
}

const initialData: DashboardData = {
  tenants: [],
  tickets: [],
};

export default function OwnerHomeScreen() {
  const { user, selectedMembership } = useAuth();

  const [dashboard, setDashboard] = useState(initialData);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch dashboard information from the existing Avasri API.
   *
   * The API client automatically attaches the authenticated
   * user's JWT and currently selected property ID.
   */
  const loadDashboard = useCallback(async (refresh = false) => {
    // Refresh state is only enabled for a user-triggered pull-to-refresh.
    // The initial loading state is already true when the screen mounts.
    if (refresh) {
      setIsRefreshing(true);
    }

    try {
      const response = await ownerDashboardService.getDashboardData();

      // Update UI state after the API request has completed.
      setDashboard(response);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard information.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Load dashboard data when the screen is mounted.
  // Keep the request inside the effect so state updates happen only
  // after the asynchronous API call has completed.
  useEffect(() => {
    let isActive = true;

    const fetchInitialDashboard = async () => {
      try {
        const response = await ownerDashboardService.getDashboardData();

        if (isActive) {
          setDashboard(response);
          setError(null);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard information.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchInitialDashboard();

    return () => {
      // Prevent state updates if the screen unmounts before the request ends.
      isActive = false;
    };
  }, []);

  // Calculate dashboard metrics from actual API records.
  const totalTenants = dashboard.tenants.length;

  const monthlyRental = dashboard.tenants.reduce(
    (total, tenant) => total + tenant.monthlyRent,
    0,
  );

  const openTickets = dashboard.tickets.filter(
    (ticket) => ticket.status === "open",
  ).length;

  const inProgressTickets = dashboard.tickets.filter(
    (ticket) => ticket.status === "in_progress",
  ).length;

  const resolvedTickets = dashboard.tickets.filter(
    (ticket) => ticket.status === "resolved" || ticket.status === "closed",
  ).length;

  const recentTickets = dashboard.tickets.slice(0, 3);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });

  const getStatusColor = (status: OwnerDashboardTicket["status"]) => {
    switch (status) {
      case "open":
        return Colors.warning;
      case "in_progress":
        return Colors.primaryLight;
      case "resolved":
      case "closed":
        return Colors.success;
      default:
        return Colors.textSecondary;
    }
  };

  const getStatusLabel = (status: OwnerDashboardTicket["status"]) => {
    switch (status) {
      case "in_progress":
        return "In Progress";
      case "open":
        return "Open";
      case "resolved":
        return "Resolved";
      case "closed":
        return "Closed";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      style={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadDashboard(true)}
          tintColor={Colors.primary}
        />
      }
    >
      {/* Welcome section */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good to see you,</Text>
          <Text style={styles.ownerName}>{firstName} 👋</Text>
          <Text style={styles.headerSubtitle}>
            Here&apos;s your property overview.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <AppIcon name="building-2" color={Colors.primary} size={25} />
        </View>
      </View>

      {/* Selected property */}
      <View style={styles.propertyCard}>
        <View style={styles.propertyIcon}>
          <AppIcon name="house" color={Colors.surface} size={20} />
        </View>

        <View style={styles.propertyInfo}>
          <Text style={styles.propertyLabel}>CURRENT PROPERTY</Text>
          <Text style={styles.propertyName}>
            {selectedMembership?.propertyName ?? "Selected Property"}
          </Text>
        </View>

        <AppIcon name="check-circle-2" color={Colors.sage} size={20} />
      </View>

      {error && (
        <View style={styles.errorCard}>
          <AppIcon name="alert-circle" color={Colors.error} size={20} />
          <View style={styles.errorContent}>
            <Text style={styles.errorTitle}>Unable to refresh dashboard</Text>
            <Text style={styles.errorMessage}>{error}</Text>
          </View>
          <Pressable onPress={() => void loadDashboard()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {/* Overview heading */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Property Overview</Text>
        <Text style={styles.sectionSubtitle}>Live statistics</Text>
      </View>

      {/* Summary cards */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <AppIcon name="users" color={Colors.primary} size={20} />
          </View>
          <Text style={styles.statValue}>{totalTenants}</Text>
          <Text style={styles.statLabel}>Total Tenants</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <AppIcon name="indian-rupee" color={Colors.success} size={20} />
          </View>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(monthlyRental)}
          </Text>
          <Text style={styles.statLabel}>Monthly Rental</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <AppIcon name="wrench" color={Colors.warning} size={20} />
          </View>
          <Text style={styles.statValue}>{openTickets}</Text>
          <Text style={styles.statLabel}>Open Requests</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <AppIcon name="clock-3" color={Colors.primaryLight} size={20} />
          </View>
          <Text style={styles.statValue}>{inProgressTickets}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
      </View>

      {/* Maintenance summary */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Maintenance Overview</Text>
      </View>

      <View style={styles.maintenanceCard}>
        <View style={styles.maintenanceMetric}>
          <Text style={styles.maintenanceValue}>
            {dashboard.tickets.length}
          </Text>
          <Text style={styles.maintenanceLabel}>Total Requests</Text>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.maintenanceMetric}>
          <Text style={[styles.maintenanceValue, { color: Colors.success }]}>
            {resolvedTickets}
          </Text>
          <Text style={styles.maintenanceLabel}>Resolved</Text>
        </View>
      </View>

      {/* Recent maintenance requests */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Requests</Text>
      </View>

      {recentTickets.length === 0 ? (
        <View style={styles.emptyCard}>
          <AppIcon
            name="clipboard-check"
            color={Colors.textSecondary}
            size={28}
          />
          <Text style={styles.emptyTitle}>No maintenance requests</Text>
          <Text style={styles.emptyDescription}>
            New tenant requests will appear here.
          </Text>
        </View>
      ) : (
        <View style={styles.ticketList}>
          {recentTickets.map((ticket) => (
            <View key={ticket._id} style={styles.ticketCard}>
              <View style={styles.ticketIcon}>
                <AppIcon name="wrench" color={Colors.primary} size={19} />
              </View>

              <View style={styles.ticketInfo}>
                <Text style={styles.ticketSubject} numberOfLines={1}>
                  {ticket.subject}
                </Text>

                <Text style={styles.ticketMeta}>
                  {ticket.tenantName} · {ticket.apartmentNumber}
                </Text>

                <Text style={styles.ticketDate}>
                  {formatDate(ticket.createdAt)}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: `${getStatusColor(ticket.status)}18` },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: getStatusColor(ticket.status) },
                  ]}
                >
                  {getStatusLabel(ticket.status)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.three,
    paddingBottom: Spacing.six,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.three,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  greeting: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  ownerName: {
    color: Colors.textPrimary,
    fontSize: 25,
    fontWeight: "700",
    marginTop: 3,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 5,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  propertyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginBottom: Spacing.four,
  },
  propertyIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  propertyInfo: {
    flex: 1,
    marginLeft: Spacing.three,
  },
  propertyLabel: {
    color: Colors.sage,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  propertyName: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.three,
    marginTop: Spacing.two,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  statCard: {
    width: "48%",
    minHeight: 125,
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.two,
  },
  statValue: {
    color: Colors.textPrimary,
    fontSize: 21,
    fontWeight: "700",
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  maintenanceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.four,
  },
  maintenanceMetric: {
    flex: 1,
    alignItems: "center",
  },
  maintenanceValue: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: "700",
  },
  maintenanceLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  verticalDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.border,
  },
  ticketList: {
    gap: Spacing.two,
  },
  ticketCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ticketIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.small,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  ticketInfo: {
    flex: 1,
    marginLeft: Spacing.two,
    marginRight: Spacing.two,
  },
  ticketSubject: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  ticketMeta: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  ticketDate: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: Radius.small,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.four,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontWeight: "600",
    fontSize: 14,
    marginTop: Spacing.two,
  },
  emptyDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderColor: Colors.error,
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  errorContent: {
    flex: 1,
    marginHorizontal: Spacing.two,
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  errorMessage: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  retryText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
});
