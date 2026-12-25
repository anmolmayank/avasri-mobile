import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { Colors, Radius, Spacing } from "@/constants/theme";

import {
  ownerDashboardService,
  type MaintenanceTicketStatus,
  type OwnerDashboardTicket,
} from "@/features/owner/services/owner-dashboard.service";

import { ScreenContainer } from "@/components/layout/screen-container";

type StatusFilter = "all" | MaintenanceTicketStatus;

const STATUS_OPTIONS: {
  label: string;
  value: StatusFilter;
}[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "In Progress", value: "in_progress" },
  { label: "Resolved", value: "resolved" },
  { label: "Closed", value: "closed" },
];

const STATUS_LABELS: Record<MaintenanceTicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

const STATUS_COLORS: Record<MaintenanceTicketStatus, string> = {
  open: "#D99A32",
  in_progress: "#3978B9",
  resolved: Colors.success,
  closed: Colors.textSecondary,
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function OwnerMaintenanceScreen() {
  const [tickets, setTickets] = useState<OwnerDashboardTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("all");

  const [selectedTicket, setSelectedTicket] =
    useState<OwnerDashboardTicket | null>(null);

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  /**
   * Fetches maintenance tickets from the backend.
   */
  const loadTickets = useCallback(async () => {
    try {
      const data = await ownerDashboardService.getMaintenanceTickets();

      setTickets(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve maintenance requests.",
      );
    }
  }, []);

  // Initial loading.
  useEffect(() => {
    let isActive = true;

    const fetchTickets = async () => {
      try {
        const data = await ownerDashboardService.getMaintenanceTickets();

        if (isActive) {
          setTickets(data);
          setError(null);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to retrieve maintenance requests.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchTickets();

    return () => {
      isActive = false;
    };
  }, []);

  /**
   * Pull-to-refresh handler.
   */
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadTickets();
    setIsRefreshing(false);
  };

  /**
   * Calculates the status summary from the complete ticket collection.
   */
  const summary = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((ticket) => ticket.status === "open").length,
      inProgress: tickets.filter((ticket) => ticket.status === "in_progress")
        .length,
      resolved: tickets.filter((ticket) => ticket.status === "resolved").length,
    };
  }, [tickets]);

  /**
   * Applies search and status filtering.
   */
  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesStatus =
        activeFilter === "all" || ticket.status === activeFilter;

      const searchableText = [
        ticket.subject,
        ticket.description,
        ticket.tenantName,
        ticket.apartmentNumber,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [tickets, searchQuery, activeFilter]);

  /**
   * Updates ticket status using the Owner-only backend endpoint.
   */
  const handleUpdateStatus = async (newStatus: MaintenanceTicketStatus) => {
    if (!selectedTicket || selectedTicket.status === newStatus) {
      return;
    }

    try {
      setIsUpdatingStatus(true);

      await ownerDashboardService.updateMaintenanceTicketStatus(
        selectedTicket._id,
        newStatus,
      );

      // Refresh the complete ticket collection after the update.
      const updatedTickets =
        await ownerDashboardService.getMaintenanceTickets();

      setTickets(updatedTickets);

      const updatedTicket = updatedTickets.find(
        (ticket) => ticket._id === selectedTicket._id,
      );

      setSelectedTicket(updatedTicket ?? null);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update maintenance request.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const renderSummaryCard = (
    label: string,
    count: number,
    color: string,
    filter: StatusFilter,
  ) => {
    const isActive = activeFilter === filter;

    return (
      <Pressable
        style={[styles.summaryCard, isActive && styles.activeSummaryCard]}
        onPress={() => setActiveFilter(filter)}
      >
        <View style={[styles.summaryIndicator, { backgroundColor: color }]} />

        <Text style={styles.summaryCount}>{count}</Text>
        <Text style={styles.summaryLabel}>{label}</Text>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading maintenance requests...</Text>
      </ScreenContainer>
    );
  }

  if (error && tickets.length === 0) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <AppIcon name="alert-circle" size={32} color={Colors.error} />

        <Text style={styles.errorTitle}>
          Unable to load maintenance requests
        </Text>

        <Text style={styles.errorMessage}>{error}</Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setIsLoading(true);
            void loadTickets().finally(() => setIsLoading(false));
          }}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </ScreenContainer>
    );
  }

  return (
    <>
      <ScreenContainer
        scrollable
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Maintenance Requests</Text>

          <Text style={styles.subtitle}>
            Manage maintenance requests raised by your tenants.
          </Text>
        </View>

        {/* Summary */}
        <View style={styles.summaryGrid}>
          {renderSummaryCard("Total", summary.total, Colors.primary, "all")}

          {renderSummaryCard("Open", summary.open, STATUS_COLORS.open, "open")}

          {renderSummaryCard(
            "In Progress",
            summary.inProgress,
            STATUS_COLORS.in_progress,
            "in_progress",
          )}

          {renderSummaryCard(
            "Resolved",
            summary.resolved,
            STATUS_COLORS.resolved,
            "resolved",
          )}
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <AppIcon name="search" size={19} color={Colors.textSecondary} />

          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search requests, tenants or apartments"
            placeholderTextColor={Colors.textSecondary}
          />

          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")}>
              <AppIcon name="x" size={17} color={Colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Status filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {STATUS_OPTIONS.map((option) => {
            const isActive = activeFilter === option.value;

            return (
              <Pressable
                key={option.value}
                style={[styles.filterChip, isActive && styles.activeFilterChip]}
                onPress={() => setActiveFilter(option.value)}
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive && styles.activeFilterText,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Request list heading */}
        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Requests</Text>

          <Text style={styles.resultCount}>{filteredTickets.length} found</Text>
        </View>

        {/* Requests */}
        {filteredTickets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <AppIcon
              name="clipboard-list"
              size={35}
              color={Colors.textSecondary}
            />

            <Text style={styles.emptyTitle}>No maintenance requests found</Text>

            <Text style={styles.emptyMessage}>
              Try changing your search or status filter.
            </Text>
          </View>
        ) : (
          filteredTickets.map((ticket) => (
            <Pressable
              key={ticket._id}
              style={styles.ticketCard}
              onPress={() => setSelectedTicket(ticket)}
            >
              <View style={styles.ticketHeader}>
                <Text style={styles.ticketSubject} numberOfLines={2}>
                  {ticket.subject}
                </Text>

                <StatusBadge status={ticket.status} />
              </View>

              <Text style={styles.ticketDescription} numberOfLines={2}>
                {ticket.description}
              </Text>

              <View style={styles.ticketMeta}>
                <View style={styles.metaItem}>
                  <AppIcon
                    name="user-round"
                    size={14}
                    color={Colors.textSecondary}
                  />

                  <Text style={styles.metaText}>{ticket.tenantName}</Text>
                </View>

                <View style={styles.metaItem}>
                  <AppIcon
                    name="house"
                    size={14}
                    color={Colors.textSecondary}
                  />

                  <Text style={styles.metaText}>{ticket.apartmentNumber}</Text>
                </View>
              </View>

              <View style={styles.ticketFooter}>
                <Text style={styles.ticketDate}>
                  Submitted {formatDate(ticket.createdAt)}
                </Text>

                <View style={styles.viewDetails}>
                  <Text style={styles.viewDetailsText}>View Details</Text>
                  <AppIcon
                    name="chevron-right"
                    size={16}
                    color={Colors.primary}
                  />
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScreenContainer>

      {/* Maintenance request details modal */}
      <Modal
        visible={selectedTicket !== null}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isUpdatingStatus) {
            setSelectedTicket(null);
          }
        }}
      >
        {selectedTicket && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderContent}>
                  <Text style={styles.modalTitle}>Request Details</Text>

                  <Text style={styles.modalSubtitle}>Maintenance request</Text>
                </View>

                <Pressable
                  style={styles.closeButton}
                  onPress={() => setSelectedTicket(null)}
                  disabled={isUpdatingStatus}
                >
                  <AppIcon name="x" size={20} color={Colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.detailSubject}>
                  {selectedTicket.subject}
                </Text>

                <View style={styles.detailStatusRow}>
                  <Text style={styles.detailLabel}>Current Status</Text>

                  <StatusBadge status={selectedTicket.status} />
                </View>

                <View style={styles.modalDivider} />

                <Text style={styles.detailLabel}>Description</Text>

                <Text style={styles.detailDescription}>
                  {selectedTicket.description}
                </Text>

                <View style={styles.modalDivider} />

                <DetailItem label="Tenant" value={selectedTicket.tenantName} />

                <DetailItem
                  label="Apartment"
                  value={selectedTicket.apartmentNumber}
                />

                <DetailItem
                  label="Submitted"
                  value={formatDate(selectedTicket.createdAt)}
                />

                <DetailItem
                  label="Last Updated"
                  value={formatDate(selectedTicket.updatedAt)}
                />

                <View style={styles.modalDivider} />

                {/* Status management */}
                <Text style={styles.statusSectionTitle}>
                  Update Request Status
                </Text>

                {STATUS_OPTIONS.filter((option) => option.value !== "all").map(
                  (option) => {
                    const status = option.value as MaintenanceTicketStatus;
                    const isSelected = selectedTicket.status === status;

                    return (
                      <Pressable
                        key={status}
                        style={[
                          styles.statusOption,
                          isSelected && styles.selectedStatusOption,
                        ]}
                        onPress={() => void handleUpdateStatus(status)}
                        disabled={isUpdatingStatus || isSelected}
                      >
                        <View
                          style={[
                            styles.statusOptionIndicator,
                            {
                              backgroundColor: STATUS_COLORS[status],
                            },
                          ]}
                        />

                        <Text
                          style={[
                            styles.statusOptionText,
                            isSelected && styles.selectedStatusText,
                          ]}
                        >
                          {STATUS_LABELS[status]}
                        </Text>

                        {isSelected && (
                          <AppIcon
                            name="check-circle-2"
                            size={19}
                            color={Colors.success}
                          />
                        )}

                        {!isSelected && isUpdatingStatus && (
                          <ActivityIndicator
                            size="small"
                            color={Colors.primary}
                          />
                        )}
                      </Pressable>
                    );
                  },
                )}

                {isUpdatingStatus && (
                  <Text style={styles.updatingText}>
                    Updating request status...
                  </Text>
                )}
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </>
  );
}

/**
 * Displays a consistent status badge across ticket cards and details.
 */
function StatusBadge({ status }: { status: MaintenanceTicketStatus }) {
  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: `${STATUS_COLORS[status]}18`,
        },
      ]}
    >
      <View
        style={[styles.statusDot, { backgroundColor: STATUS_COLORS[status] }]}
      />

      <Text style={[styles.statusBadgeText, { color: STATUS_COLORS[status] }]}>
        {STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailItem}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailItemValue}>{value}</Text>
    </View>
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
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.four,
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.three,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  header: {
    marginBottom: Spacing.four,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 23,
    fontWeight: "700",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.one,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  summaryCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    padding: Spacing.three,
  },
  activeSummaryCard: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  summaryIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: Spacing.two,
  },
  summaryCount: {
    color: Colors.textPrimary,
    fontSize: 23,
    fontWeight: "700",
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.one,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three,
    height: 48,
    gap: Spacing.two,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 13,
  },
  filterContainer: {
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  filterChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.large,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeFilterChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  activeFilterText: {
    color: Colors.surface,
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.two,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  resultCount: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  ticketCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
    marginBottom: Spacing.two,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.two,
  },
  ticketSubject: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  ticketDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: Spacing.two,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  ticketMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.three,
    marginTop: Spacing.three,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  ticketFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Spacing.three,
    paddingTop: Spacing.two,
  },
  ticketDate: {
    color: Colors.textSecondary,
    fontSize: 10,
  },
  viewDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  viewDetailsText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.five,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
    marginTop: Spacing.three,
  },
  emptyMessage: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(23, 53, 43, 0.45)",
  },
  modalCard: {
    maxHeight: "90%",
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.extraLarge,
    borderTopRightRadius: Radius.extraLarge,
    padding: Spacing.four,
    paddingBottom: Spacing.five,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  modalHeaderContent: {
    flex: 1,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: "700",
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.one,
  },
  closeButton: {
    padding: Spacing.two,
  },
  detailSubject: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: Spacing.three,
  },
  detailStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  detailDescription: {
    color: Colors.textPrimary,
    fontSize: 13,
    lineHeight: 21,
    marginTop: Spacing.two,
  },
  modalDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.three,
  },
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: Spacing.two,
  },
  detailItemValue: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  statusSectionTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: Spacing.two,
  },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
  },
  selectedStatusOption: {
    borderColor: Colors.primary,
    backgroundColor: Colors.background,
  },
  statusOptionIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusOptionText: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "500",
  },
  selectedStatusText: {
    fontWeight: "700",
  },
  updatingText: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  retryButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    marginTop: Spacing.four,
  },
  retryButtonText: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: "600",
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    marginTop: Spacing.three,
  },
  errorMessage: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: Spacing.two,
  },
});
