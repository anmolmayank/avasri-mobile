import { File } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";

import {
  tenantProfileService,
  type TenantProfile,
} from "@/features/tenant/services/tenant-profile.service";

export default function TenantMyHomeScreen() {
  const { user, selectedMembership } = useAuth();

  const [profile, setProfile] = useState<TenantProfile | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  /**
   * Fetch the current tenant's profile.
   *
   * Refresh mode is used by pull-to-refresh.
   */
  const loadProfile = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError(null);

    try {
      const data = await tenantProfileService.getMyProfile();

      setProfile(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your property information.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  /**
   * Load the tenant profile when the screen mounts.
   */
  useEffect(() => {
    let isActive = true;

    // Defer the initial API call until after the effect has completed.
    const initializeProfile = async () => {
      await Promise.resolve();

      if (isActive) {
        await loadProfile();
      }
    };

    void initializeProfile();

    // Prevent the initialization from starting if the screen unmounts.
    return () => {
      isActive = false;
    };
  }, [loadProfile]);

  /**
   * Format currency using Indian numbering conventions.
   */
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  /**
   * Format API dates for display.
   */
  const formatDate = (date: string): string => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  /**
   * Convert agreement size from bytes into a readable format.
   */
  const formatFileSize = (size: number): string => {
    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  /**
   * Download and open the tenant's rental agreement.
   *
   * The service handles authenticated binary downloading.
   * The screen handles native preview and sharing.
   */
  const handleDownloadAgreement = async () => {
    setIsDownloading(true);
    setDownloadError(null);

    try {
      const file = await tenantProfileService.downloadMyAgreement();

      // Prefer the device's native document preview.
      if (await File.canPreview(file)) {
        await file.preview({
          title: "Rental Agreement",
        });
      } else if (await Sharing.isAvailableAsync()) {
        // Fall back to the native share sheet when preview is unavailable.
        await Sharing.shareAsync(file.uri, {
          dialogTitle: "Rental Agreement",
          mimeType: "application/pdf",
        });
      } else {
        throw new Error(
          "This device cannot preview or share the downloaded agreement.",
        );
      }
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : "Unable to open the rental agreement.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Loading state.
   */
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />

        <Text style={styles.loadingText}>
          Loading your property information...
        </Text>
      </View>
    );
  }

  /**
   * Profile error state.
   */
  if (error && !profile) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIcon}>
          <Text style={styles.errorIconText}>!</Text>
        </View>

        <Text style={styles.errorTitle}>Unable to load your home</Text>

        <Text style={styles.errorMessage}>{error}</Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => void loadProfile()}
        >
          <Text style={styles.retryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!profile) {
    return null;
  }

  const agreement = profile.rentalAgreement;

  const propertyName = selectedMembership?.propertyName ?? "Selected Property";

  const firstName =
    profile.tenantName?.split(" ")[0] ?? user?.name?.split(" ")[0] ?? "there";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadProfile(true)}
          tintColor={Colors.primary}
        />
      }
    >
      {/* Screen heading */}
      <View style={styles.header}>
        <Text style={styles.subtitle}>MY PROPERTY</Text>

        <Text style={styles.title}>My Home</Text>

        <Text style={styles.description}>
          Hello {firstName}, here are your property and tenancy details.
        </Text>
      </View>

      {/* Selected property */}
      <View style={styles.propertyCard}>
        <View style={styles.propertyIcon}>
          <Text style={styles.propertyIconText}>⌂</Text>
        </View>

        <View style={styles.propertyInfo}>
          <Text style={styles.propertyLabel}>CURRENT PROPERTY</Text>

          <Text style={styles.propertyName}>{propertyName}</Text>

          <Text style={styles.propertyApartment}>
            Apartment {profile.apartmentNumber}
          </Text>
        </View>

        <View style={styles.activeBadge}>
          <View style={styles.activeDot} />
          <Text style={styles.activeText}>Linked</Text>
        </View>
      </View>

      {/* Profile refresh error */}
      {error && (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>{error}</Text>
        </View>
      )}

      {/* Tenancy overview */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tenancy Overview</Text>

        <View style={styles.rentCard}>
          <Text style={styles.rentLabel}>MONTHLY RENT</Text>

          <Text style={styles.rentValue}>
            {formatCurrency(profile.monthlyRent)}
          </Text>

          <Text style={styles.rentDescription}>
            Your recorded monthly rental amount
          </Text>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Tenant Name</Text>
              <Text style={styles.detailValue}>{profile.tenantName}</Text>
            </View>

            <View style={styles.detailIcon}>
              <Text style={styles.detailIconText}>T</Text>
            </View>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Apartment Number</Text>
              <Text style={styles.detailValue}>{profile.apartmentNumber}</Text>
            </View>

            <View style={styles.detailIcon}>
              <Text style={styles.detailIconText}>H</Text>
            </View>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Tenant Record Created</Text>
              <Text style={styles.detailValue}>
                {formatDate(profile.createdAt)}
              </Text>
            </View>

            <View style={styles.detailIcon}>
              <Text style={styles.detailIconText}>D</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Rental agreement */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Rental Agreement</Text>

          {agreement && (
            <View style={styles.availableBadge}>
              <Text style={styles.availableText}>Available</Text>
            </View>
          )}
        </View>

        {agreement ? (
          <View style={styles.agreementCard}>
            <View style={styles.agreementHeader}>
              <View style={styles.pdfIcon}>
                <Text style={styles.pdfIconText}>PDF</Text>
              </View>

              <View style={styles.agreementInfo}>
                <Text style={styles.agreementName} numberOfLines={2}>
                  {agreement.originalName}
                </Text>

                <Text style={styles.agreementMetadata}>
                  {formatFileSize(agreement.size)} · PDF document
                </Text>
              </View>
            </View>

            <View style={styles.agreementDivider} />

            <View style={styles.uploadedRow}>
              <Text style={styles.uploadedLabel}>Uploaded on</Text>

              <Text style={styles.uploadedValue}>
                {formatDate(agreement.uploadedAt)}
              </Text>
            </View>

            {downloadError && (
              <View style={styles.downloadErrorCard}>
                <Text style={styles.downloadErrorText}>{downloadError}</Text>
              </View>
            )}

            <Pressable
              style={[
                styles.downloadButton,
                isDownloading && styles.disabledButton,
              ]}
              onPress={handleDownloadAgreement}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <View style={styles.downloadLoading}>
                  <ActivityIndicator color="#FFFFFF" size="small" />

                  <Text style={styles.downloadButtonText}>
                    Preparing document...
                  </Text>
                </View>
              ) : (
                <Text style={styles.downloadButtonText}>
                  Download / View Agreement
                </Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.emptyAgreementCard}>
            <View style={styles.emptyAgreementIcon}>
              <Text style={styles.emptyAgreementIconText}>PDF</Text>
            </View>

            <Text style={styles.emptyAgreementTitle}>
              No rental agreement available
            </Text>

            <Text style={styles.emptyAgreementDescription}>
              Your property owner has not uploaded a rental agreement yet.
              Please contact your property owner for assistance.
            </Text>
          </View>
        )}
      </View>

      {/* Information note */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Property information</Text>

        <Text style={styles.infoDescription}>
          Your tenancy details are retrieved from your selected property. If any
          information appears incorrect, please contact your property owner.
        </Text>
      </View>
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
    paddingBottom: Spacing.six,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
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
    fontSize: 25,
    fontWeight: "700",
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: Spacing.two,
  },
  propertyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.large,
    padding: Spacing.three,
    marginBottom: Spacing.four,
    gap: Spacing.two,
  },
  propertyIcon: {
    width: 46,
    height: 46,
    borderRadius: Radius.medium,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  propertyIconText: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "600",
  },
  propertyInfo: {
    flex: 1,
  },
  propertyLabel: {
    color: "#D7E9DD",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  propertyName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginTop: Spacing.one,
  },
  propertyApartment: {
    color: "#D7E9DD",
    fontSize: 12,
    marginTop: Spacing.one,
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    gap: 5,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.sage,
  },
  activeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  section: {
    marginBottom: Spacing.four,
    gap: Spacing.three,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
  },
  rentCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.large,
    padding: Spacing.four,
  },
  rentLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  rentValue: {
    color: Colors.primary,
    fontSize: 29,
    fontWeight: "700",
    marginTop: Spacing.two,
  },
  rentDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.one,
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  detailValue: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
    marginTop: Spacing.one,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  detailIconText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  detailDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
  },
  availableBadge: {
    backgroundColor: "#E4F4E9",
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
  },
  availableText: {
    color: Colors.success,
    fontSize: 11,
    fontWeight: "700",
  },
  agreementCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.large,
    padding: Spacing.three,
  },
  agreementHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  pdfIcon: {
    width: 48,
    height: 52,
    borderRadius: Radius.medium,
    backgroundColor: "#FCEAEA",
    alignItems: "center",
    justifyContent: "center",
  },
  pdfIconText: {
    color: Colors.error,
    fontSize: 12,
    fontWeight: "800",
  },
  agreementInfo: {
    flex: 1,
  },
  agreementName: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  agreementMetadata: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: Spacing.one,
  },
  agreementDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.three,
  },
  uploadedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
  },
  uploadedLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  uploadedValue: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  downloadButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    alignItems: "center",
    marginTop: Spacing.three,
  },
  downloadButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  downloadLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  disabledButton: {
    opacity: 0.65,
  },
  downloadErrorCard: {
    backgroundColor: "#FCEAEA",
    borderRadius: Radius.small,
    padding: Spacing.two,
    marginTop: Spacing.three,
  },
  downloadErrorText: {
    color: Colors.error,
    fontSize: 12,
  },
  emptyAgreementCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.large,
    padding: Spacing.four,
    alignItems: "center",
  },
  emptyAgreementIcon: {
    width: 54,
    height: 54,
    borderRadius: Radius.large,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.three,
  },
  emptyAgreementIconText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "800",
  },
  emptyAgreementTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyAgreementDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  infoCard: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radius.medium,
    padding: Spacing.three,
  },
  infoTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  infoDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: Spacing.two,
  },
  warningCard: {
    backgroundColor: "#FFF2D9",
    borderRadius: Radius.medium,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  warningText: {
    color: "#946200",
    fontSize: 12,
    lineHeight: 18,
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.large,
    backgroundColor: "#FCEAEA",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.three,
  },
  errorIconText: {
    color: Colors.error,
    fontSize: 24,
    fontWeight: "700",
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  errorMessage: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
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
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
