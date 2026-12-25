import { useCallback, useEffect, useState } from "react";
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

import { Colors, Radius, Spacing } from "@/constants/theme";

import {
  tenantMaintenanceService,
  type TenantMaintenanceRequest,
  type TenantMaintenanceStatus,
} from "@/features/tenant/services/maintenance.service";

/**
 * Centralized status configuration.
 * Keeps the status badge appearance consistent.
 */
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

export default function TenantRequestsScreen() {
  const [requests, setRequests] = useState<TenantMaintenanceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Request form state.
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Fetch maintenance requests for the authenticated tenant.
   *
   * The API automatically uses the authenticated user's
   * JWT and currently selected property context.
   */
  const loadRequests = useCallback(async () => {
    try {
      setError(null);

      const data = await tenantMaintenanceService.getMyRequests();

      setRequests(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load maintenance requests.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  /**
   * Initial request loading.
   *
   * Uses an async function inside useEffect to avoid
   * synchronous state updates inside the effect body.
   */
  useEffect(() => {
    let isMounted = true;

    const fetchInitialRequests = async () => {
      try {
        const data = await tenantMaintenanceService.getMyRequests();

        if (isMounted) {
          setRequests(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load maintenance requests.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchInitialRequests();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Pull-to-refresh handler.
   */
  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadRequests();
  };

  /**
   * Open the request creation modal.
   */
  const openCreateModal = () => {
    setSubject("");
    setDescription("");
    setFormError(null);
    setIsModalVisible(true);
  };

  /**
   * Close the request creation modal.
   */
  const closeCreateModal = () => {
    if (isSubmitting) return;

    setIsModalVisible(false);
    setFormError(null);
  };

  /**
   * Validate and submit a maintenance request.
   */
  const handleSubmitRequest = async () => {
    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();

    if (!trimmedSubject) {
      setFormError("Please enter a maintenance request subject.");
      return;
    }

    if (!trimmedDescription) {
      setFormError("Please provide a description of the issue.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);

    try {
      await tenantMaintenanceService.createRequest({
        subject: trimmedSubject,
        description: trimmedDescription,
      });

      setIsModalVisible(false);
      setSubject("");
      setDescription("");

      setSuccessMessage("Your maintenance request was submitted successfully.");

      // Refresh the request list after successful creation.
      await loadRequests();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to submit your maintenance request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Format API timestamps for display.
   *
   * Example: 22 Dec 2026, 10:30 AM
   */
  const formatDateTime = (date: string): string => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  /**
   * Render a maintenance ticket status badge.
   */
  const renderStatus = (status: TenantMaintenanceStatus) => {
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
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading maintenance requests...</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Screen heading */}
        <View style={styles.header}>
          <Text style={styles.subtitle}>MY REQUESTS</Text>

          <Text style={styles.title}>Maintenance Requests</Text>

          <Text style={styles.description}>
            Report maintenance issues and track the progress of your requests.
          </Text>
        </View>

        {/* Summary card */}
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>Total Requests</Text>
            <Text style={styles.summaryValue}>{requests.length}</Text>
          </View>

          <View style={styles.summaryIcon}>
            <Text style={styles.summaryIconText}>R</Text>
          </View>
        </View>

        {/* Create request button */}
        <Pressable style={styles.createButton} onPress={openCreateModal}>
          <Text style={styles.createButtonText}>
            + Create Maintenance Request
          </Text>
        </Pressable>

        {/* Success feedback */}
        {successMessage && (
          <View style={styles.successCard}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        )}

        {/* API error */}
        {error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load requests</Text>

            <Text style={styles.errorMessage}>{error}</Text>

            <Pressable
              onPress={() => {
                setIsLoading(true);
                void loadRequests();
              }}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}

        {/* Empty state */}
        {!error && requests.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No maintenance requests yet</Text>

            <Text style={styles.emptyDescription}>
              You haven&apos;t submitted any maintenance requests. Create your
              first request whenever you need assistance.
            </Text>
          </View>
        )}

        {/* Request list */}
        {requests.length > 0 && (
          <View style={styles.requestSection}>
            <Text style={styles.sectionTitle}>Your Requests</Text>

            {requests.map((request) => (
              <View key={request.ticketId} style={styles.requestCard}>
                {/* Request heading and status */}
                <View style={styles.requestHeader}>
                  <View style={styles.requestInfo}>
                    <Text style={styles.requestLabel}>MAINTENANCE REQUEST</Text>

                    <Text style={styles.requestId}>
                      #{request.ticketId.slice(-8).toUpperCase()}
                    </Text>
                  </View>

                  {renderStatus(request.status)}
                </View>

                <View style={styles.requestDivider} />

                {/* Actual request subject */}
                <Text style={styles.requestSubject}>{request.subject}</Text>

                {/* Actual issue description */}
                <Text style={styles.requestDescription}>
                  {request.description}
                </Text>

                <View style={styles.requestDivider} />

                {/* Submission and update timestamps */}
                <View style={styles.requestDateContainer}>
                  <View style={styles.requestDateRow}>
                    <Text style={styles.requestDateLabel}>Submitted</Text>

                    <Text style={styles.requestDateValue}>
                      {formatDateTime(request.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.requestDateRow}>
                    <Text style={styles.requestDateLabel}>Last updated</Text>

                    <Text style={styles.requestDateValue}>
                      {formatDateTime(request.updatedAt)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create maintenance request modal */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeCreateModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderContent}>
                <Text style={styles.modalTitle}>Create Request</Text>

                <Text style={styles.modalSubtitle}>
                  Tell us what needs attention.
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={closeCreateModal}
                disabled={isSubmitting}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>

            {/* Subject */}
            <Text style={styles.inputLabel}>
              Subject <Text style={styles.required}>*</Text>
            </Text>

            <TextInput
              style={styles.textInput}
              placeholder="e.g. Water leakage"
              placeholderTextColor={Colors.textSecondary}
              value={subject}
              onChangeText={setSubject}
              maxLength={120}
              editable={!isSubmitting}
            />

            {/* Description */}
            <Text style={styles.inputLabel}>
              Description <Text style={styles.required}>*</Text>
            </Text>

            <TextInput
              style={[styles.textInput, styles.descriptionInput]}
              placeholder="Describe the maintenance issue in detail..."
              placeholderTextColor={Colors.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              maxLength={2000}
              editable={!isSubmitting}
            />

            <Text style={styles.characterCount}>
              {description.length}/2000 characters
            </Text>

            {/* Form validation/API error */}
            {formError && (
              <View style={styles.formErrorCard}>
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            )}

            {/* Submit */}
            <Pressable
              style={[
                styles.submitButton,
                isSubmitting && styles.disabledButton,
              ]}
              onPress={handleSubmitRequest}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <View style={styles.submitLoading}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.submitButtonText}>Submitting...</Text>
                </View>
              ) : (
                <Text style={styles.submitButtonText}>Submit Request</Text>
              )}
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={closeCreateModal}
              disabled={isSubmitting}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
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
    marginBottom: Spacing.four,
  },
  subtitle: {
    color: Colors.primaryLight,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: Spacing.one,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: "700",
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: Spacing.two,
    lineHeight: 21,
  },
  summaryCard: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.large,
    padding: Spacing.four,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.three,
  },
  summaryLabel: {
    color: "#E1EEE5",
    fontSize: 13,
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "700",
    marginTop: Spacing.one,
  },
  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: Radius.medium,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryIconText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  createButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  successCard: {
    backgroundColor: "#E4F4E9",
    borderRadius: Radius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  successText: {
    color: "#1F7A4C",
    fontSize: 13,
    fontWeight: "600",
  },
  requestSection: {
    gap: Spacing.three,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  requestCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
  },
  requestHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  requestInfo: {
    flex: 1,
  },
  requestLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  requestId: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginTop: Spacing.one,
  },
  statusBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  requestDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.three,
  },
  requestSubject: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 23,
    marginBottom: Spacing.two,
  },
  requestDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  requestDateContainer: {
    gap: Spacing.two,
  },
  requestDateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.two,
  },
  requestDateLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  requestDateValue: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: "500",
    textAlign: "right",
    flexShrink: 1,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.large,
    padding: Spacing.four,
    alignItems: "center",
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  errorCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  errorTitle: {
    color: Colors.error,
    fontSize: 15,
    fontWeight: "700",
  },
  errorMessage: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.two,
  },
  retryText: {
    color: Colors.primaryLight,
    fontSize: 14,
    fontWeight: "700",
    marginTop: Spacing.three,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(23, 53, 43, 0.45)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.extraLarge,
    borderTopRightRadius: Radius.extraLarge,
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.four,
  },
  modalHeaderContent: {
    flex: 1,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 21,
    fontWeight: "700",
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.one,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonText: {
    color: Colors.textPrimary,
    fontSize: 26,
    lineHeight: 29,
  },
  inputLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: Spacing.two,
    marginTop: Spacing.three,
  },
  required: {
    color: Colors.error,
  },
  textInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  descriptionInput: {
    minHeight: 120,
  },
  characterCount: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: "right",
    marginTop: Spacing.one,
  },
  formErrorCard: {
    backgroundColor: "#FCEAEA",
    borderRadius: Radius.small,
    padding: Spacing.three,
    marginTop: Spacing.three,
  },
  formErrorText: {
    color: Colors.error,
    fontSize: 13,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    alignItems: "center",
    marginTop: Spacing.four,
  },
  disabledButton: {
    opacity: 0.65,
  },
  submitLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  cancelButton: {
    paddingVertical: Spacing.three,
    alignItems: "center",
    marginTop: Spacing.one,
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
});
