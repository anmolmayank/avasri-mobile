import { ScreenContainer } from "@/components/layout/screen-container";
import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { AppIcon } from "@/components/ui/app-icon";
import { Colors, Radius, Spacing } from "@/constants/theme";

import {
  ownerDashboardService,
  type OwnerDashboardTenant,
} from "@/features/owner/services/owner-dashboard.service";

import { rentalAgreementService } from "@/features/owner/services/rental-agreement.service";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const MAX_AGREEMENT_SIZE = 10 * 1024 * 1024;

interface TenantFormErrors {
  tenantName?: string;
  apartmentNumber?: string;
  monthlyRent?: string;
}

export default function OwnerTenantDetailsScreen() {
  const { tenantId } = useLocalSearchParams<{ tenantId: string }>();

  const [tenant, setTenant] = useState<OwnerDashboardTenant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rental agreement operation states.
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Tenant editing states.
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isSavingTenant, setIsSavingTenant] = useState(false);

  const [tenantName, setTenantName] = useState("");
  const [apartmentNumber, setApartmentNumber] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");

  const [formErrors, setFormErrors] = useState<TenantFormErrors>({});

  const isAgreementActionDisabled = isUploading || isDeleting || isDownloading;

  /**
   * Retrieves the latest tenant information from the backend.
   */
  const fetchTenant = async () => {
    if (!tenantId) {
      throw new Error("Invalid tenant reference.");
    }

    const data = await ownerDashboardService.getTenantById(tenantId);

    setTenant(data);
    setError(null);
  };

  // Initial tenant data loading.
  useEffect(() => {
    let isActive = true;

    const loadTenant = async () => {
      try {
        if (!tenantId) {
          throw new Error("Invalid tenant reference.");
        }

        const data = await ownerDashboardService.getTenantById(tenantId);

        if (isActive) {
          setTenant(data);
          setError(null);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to retrieve tenant information.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadTenant();

    return () => {
      isActive = false;
    };
  }, [tenantId]);

  /**
   * Opens the edit form and prepopulates it with current tenant data.
   */
  const handleOpenEditModal = () => {
    if (!tenant) return;

    setTenantName(tenant.tenantName);
    setApartmentNumber(tenant.apartmentNumber);
    setMonthlyRent(String(tenant.monthlyRent));

    setFormErrors({});
    setIsEditModalVisible(true);
  };

  /**
   * Validates the tenant edit form.
   */
  const validateTenantForm = (): boolean => {
    const errors: TenantFormErrors = {};

    const trimmedName = tenantName.trim();
    const trimmedApartment = apartmentNumber.trim();
    const rent = Number(monthlyRent);

    if (!trimmedName) {
      errors.tenantName = "Tenant name is required.";
    }

    if (!trimmedApartment) {
      errors.apartmentNumber = "Apartment number is required.";
    }

    if (!monthlyRent.trim()) {
      errors.monthlyRent = "Monthly rent is required.";
    } else if (!Number.isFinite(rent) || rent <= 0) {
      errors.monthlyRent = "Enter a valid monthly rent greater than zero.";
    }

    setFormErrors(errors);

    return Object.keys(errors).length === 0;
  };

  /**
   * Saves the updated tenant information through the backend API.
   */
  const handleSaveTenant = async () => {
    if (!validateTenantForm()) {
      return;
    }

    try {
      setIsSavingTenant(true);

      const updatedTenant = await ownerDashboardService.updateTenant(tenantId, {
        tenantName: tenantName.trim(),
        apartmentNumber: apartmentNumber.trim(),
        monthlyRent: Number(monthlyRent),
      });

      setTenant(updatedTenant);
      setIsEditModalVisible(false);
      setFormErrors({});

      Alert.alert(
        "Tenant Updated",
        "Tenant information has been updated successfully.",
      );
    } catch (err) {
      Alert.alert(
        "Update Failed",
        err instanceof Error
          ? err.message
          : "Unable to update tenant information.",
      );
    } finally {
      setIsSavingTenant(false);
    }
  };

  /**
   * Opens the device document picker and uploads the selected PDF.
   */
  const handleUploadAgreement = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets.length) {
        return;
      }

      const selectedFile = result.assets[0];

      if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
        Alert.alert("Invalid File", "Please select a PDF document.");
        return;
      }

      if (selectedFile.size != null && selectedFile.size > MAX_AGREEMENT_SIZE) {
        Alert.alert(
          "File Too Large",
          "The rental agreement cannot exceed 10 MB.",
        );
        return;
      }

      setIsUploading(true);
      setUploadProgress(0);

      await rentalAgreementService.uploadAgreement(
        tenantId,
        selectedFile.uri,
        selectedFile.name,
        selectedFile.size,
        selectedFile.mimeType,
        setUploadProgress,
      );

      await fetchTenant();

      Alert.alert(
        "Upload Successful",
        "The rental agreement has been uploaded successfully.",
      );
    } catch (err) {
      Alert.alert(
        "Upload Failed",
        err instanceof Error
          ? err.message
          : "Unable to upload the rental agreement.",
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  /**
   * Downloads and opens the agreement using authenticated API access.
   */
  const handleViewAgreement = async () => {
    try {
      setIsDownloading(true);

      await rentalAgreementService.downloadAndPreviewAgreement(tenantId);
    } catch (err) {
      Alert.alert(
        "Unable to Open Agreement",
        err instanceof Error
          ? err.message
          : "Unable to download or preview the rental agreement.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  /**
   * Displays confirmation before deleting an existing agreement.
   */
  const handleDeleteAgreement = () => {
    Alert.alert(
      "Delete Rental Agreement",
      "Are you sure you want to delete this rental agreement? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void confirmDeleteAgreement();
          },
        },
      ],
    );
  };

  /**
   * Executes agreement deletion after user confirmation.
   */
  const confirmDeleteAgreement = async () => {
    try {
      setIsDeleting(true);

      await rentalAgreementService.deleteAgreement(tenantId);

      await fetchTenant();

      Alert.alert(
        "Agreement Deleted",
        "The rental agreement has been deleted successfully.",
      );
    } catch (err) {
      Alert.alert(
        "Delete Failed",
        err instanceof Error
          ? err.message
          : "Unable to delete the rental agreement.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading tenant details...</Text>
      </ScreenContainer>
    );
  }

  if (error || !tenant) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <AppIcon name="alert-circle" size={32} color={Colors.error} />

        <Text style={styles.errorTitle}>Unable to load tenant</Text>

        <Text style={styles.errorMessage}>
          {error ?? "Tenant information is unavailable."}
        </Text>

        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </Pressable>
      </ScreenContainer>
    );
  }

  const hasAgreement = Boolean(tenant.rentalAgreement);

  return (
    <>
      <ScreenContainer scrollable style={styles.content}>
        {/* Navigation */}
        <Pressable style={styles.backLink} onPress={() => router.back()}>
          <AppIcon name="chevron-right" size={19} color={Colors.primary} />
          <Text style={styles.backLinkText}>Back to Tenants</Text>
        </Pressable>

        {/* Tenant heading */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {tenant.tenantName?.charAt(0).toUpperCase() || "T"}
            </Text>
          </View>

          <Text style={styles.tenantName}>{tenant.tenantName}</Text>

          <Text style={styles.apartmentNumber}>
            Apartment {tenant.apartmentNumber}
          </Text>
        </View>

        {/* Tenant information */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tenant Information</Text>

          <Pressable
            style={styles.editButton}
            onPress={handleOpenEditModal}
            disabled={isSavingTenant}
          >
            <AppIcon name="edit-2" size={15} color={Colors.primary} />
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow
            label="Tenant Name"
            value={tenant.tenantName}
            icon="user-round"
          />

          <View style={styles.divider} />

          <DetailRow
            label="Apartment Number"
            value={tenant.apartmentNumber}
            icon="house"
          />

          <View style={styles.divider} />

          <DetailRow
            label="Monthly Rent"
            value={currencyFormatter.format(Number(tenant.monthlyRent) || 0)}
            icon="indian-rupee"
          />

          <View style={styles.divider} />

          <DetailRow
            label="Tenant Since"
            value={new Date(tenant.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            icon="calendar-days"
          />
        </View>

        {/* Rental agreement */}
        <Text style={styles.sectionTitle}>Rental Agreement</Text>

        <View style={styles.agreementCard}>
          <View style={styles.agreementIcon}>
            <AppIcon name="file-text" size={25} color={Colors.primary} />
          </View>

          <View style={styles.agreementInfo}>
            <Text style={styles.agreementTitle}>
              {tenant.rentalAgreement?.originalName ?? "Rental Agreement"}
            </Text>

            <Text style={styles.agreementDescription}>
              {tenant.rentalAgreement
                ? `Uploaded ${new Date(
                    tenant.rentalAgreement.uploadedAt,
                  ).toLocaleDateString("en-IN")}`
                : "No rental agreement has been uploaded."}
            </Text>

            {tenant.rentalAgreement && (
              <Text style={styles.fileSize}>
                {(tenant.rentalAgreement.size / (1024 * 1024)).toFixed(2)} MB
              </Text>
            )}
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: hasAgreement
                  ? Colors.surfaceSecondary
                  : "#F5E8E5",
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: hasAgreement ? Colors.success : Colors.error,
                },
              ]}
            >
              {hasAgreement ? "Available" : "Missing"}
            </Text>
          </View>
        </View>

        {/* Upload progress */}
        {isUploading && (
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Uploading agreement...</Text>

              <Text style={styles.progressPercentage}>{uploadProgress}%</Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${uploadProgress}%` }]}
              />
            </View>
          </View>
        )}

        {/* Agreement actions */}
        <View style={styles.actionContainer}>
          {hasAgreement && (
            <Pressable
              style={[
                styles.viewButton,
                isAgreementActionDisabled && styles.disabledButton,
              ]}
              onPress={() => void handleViewAgreement()}
              disabled={isAgreementActionDisabled}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <AppIcon name="file-text" size={18} color={Colors.primary} />
              )}

              <Text style={styles.viewButtonText}>
                {isDownloading ? "Opening Agreement..." : "View Agreement"}
              </Text>
            </Pressable>
          )}

          <Pressable
            style={[
              styles.uploadButton,
              isAgreementActionDisabled && styles.disabledButton,
            ]}
            onPress={() => void handleUploadAgreement()}
            disabled={isAgreementActionDisabled}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={Colors.surface} />
            ) : (
              <AppIcon name="file-text" size={18} color={Colors.surface} />
            )}

            <Text style={styles.uploadButtonText}>
              {isUploading
                ? "Uploading..."
                : hasAgreement
                  ? "Replace Agreement"
                  : "Upload Agreement"}
            </Text>
          </Pressable>

          {hasAgreement && (
            <Pressable
              style={[
                styles.deleteButton,
                isAgreementActionDisabled && styles.disabledButton,
              ]}
              onPress={handleDeleteAgreement}
              disabled={isAgreementActionDisabled}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={Colors.error} />
              ) : (
                <Text style={styles.deleteButtonText}>Delete Agreement</Text>
              )}
            </Pressable>
          )}

          <Text style={styles.uploadHint}>
            PDF documents only. Maximum file size: 10 MB.
          </Text>
        </View>
      </ScreenContainer>

      {/* Edit tenant modal */}
      <Modal
        visible={isEditModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!isSavingTenant) {
            setIsEditModalVisible(false);
          }
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Tenant</Text>
                <Text style={styles.modalSubtitle}>
                  Update tenant information
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={() => setIsEditModalVisible(false)}
                disabled={isSavingTenant}
              >
                <AppIcon name="x" size={20} color={Colors.textSecondary} />
              </Pressable>
            </View>

            {/* Tenant name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tenant Name</Text>

              <TextInput
                style={[
                  styles.textInput,
                  formErrors.tenantName && styles.inputError,
                ]}
                value={tenantName}
                onChangeText={(value) => {
                  setTenantName(value);
                  setFormErrors((previous) => ({
                    ...previous,
                    tenantName: undefined,
                  }));
                }}
                placeholder="Enter tenant name"
                placeholderTextColor={Colors.textSecondary}
                editable={!isSavingTenant}
                autoCapitalize="words"
              />

              {formErrors.tenantName && (
                <Text style={styles.errorText}>{formErrors.tenantName}</Text>
              )}
            </View>

            {/* Apartment number */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Apartment Number</Text>

              <TextInput
                style={[
                  styles.textInput,
                  formErrors.apartmentNumber && styles.inputError,
                ]}
                value={apartmentNumber}
                onChangeText={(value) => {
                  setApartmentNumber(value);
                  setFormErrors((previous) => ({
                    ...previous,
                    apartmentNumber: undefined,
                  }));
                }}
                placeholder="Enter apartment number"
                placeholderTextColor={Colors.textSecondary}
                editable={!isSavingTenant}
                autoCapitalize="characters"
              />

              {formErrors.apartmentNumber && (
                <Text style={styles.errorText}>
                  {formErrors.apartmentNumber}
                </Text>
              )}
            </View>

            {/* Monthly rent */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Monthly Rent (₹)</Text>

              <TextInput
                style={[
                  styles.textInput,
                  formErrors.monthlyRent && styles.inputError,
                ]}
                value={monthlyRent}
                onChangeText={(value) => {
                  setMonthlyRent(value);
                  setFormErrors((previous) => ({
                    ...previous,
                    monthlyRent: undefined,
                  }));
                }}
                placeholder="Enter monthly rent"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="decimal-pad"
                editable={!isSavingTenant}
              />

              {formErrors.monthlyRent && (
                <Text style={styles.errorText}>{formErrors.monthlyRent}</Text>
              )}
            </View>

            {/* Form actions */}
            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setIsEditModalVisible(false)}
                disabled={isSavingTenant}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.saveButton,
                  isSavingTenant && styles.disabledButton,
                ]}
                onPress={() => void handleSaveTenant()}
                disabled={isSavingTenant}
              >
                {isSavingTenant ? (
                  <ActivityIndicator size="small" color={Colors.surface} />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

interface DetailRowProps {
  label: string;
  value: string;
  icon: "user-round" | "house" | "indian-rupee" | "calendar-days";
}

function DetailRow({ label, value, icon }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <AppIcon name={icon} size={18} color={Colors.primary} />
      </View>

      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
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
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  backLinkText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "600",
    marginLeft: Spacing.one,
  },
  header: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.four,
    marginBottom: Spacing.four,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.two,
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 27,
    fontWeight: "700",
  },
  tenantName: {
    fontSize: 21,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  apartmentNumber: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.two,
    marginTop: Spacing.two,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: Spacing.two,
    marginTop: Spacing.two,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  editButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.four,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.three,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    flex: 1,
    marginLeft: Spacing.three,
  },
  detailLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  agreementCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
  },
  agreementIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  agreementInfo: {
    flex: 1,
    marginHorizontal: Spacing.two,
  },
  agreementTitle: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  agreementDescription: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  fileSize: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  statusBadge: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  progressContainer: {
    marginTop: Spacing.three,
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.two,
  },
  progressLabel: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  progressPercentage: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  progressTrack: {
    height: 7,
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.primaryLight,
    borderRadius: 5,
  },
  actionContainer: {
    marginTop: Spacing.three,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    gap: Spacing.two,
  },
  viewButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  uploadButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  uploadButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: "600",
  },
  deleteButton: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
  },
  deleteButtonText: {
    color: Colors.error,
    fontSize: 13,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.6,
  },
  uploadHint: {
    color: Colors.textSecondary,
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(23, 53, 43, 0.45)",
    justifyContent: "center",
    padding: Spacing.three,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: "700",
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.one,
  },
  closeButton: {
    padding: Spacing.one,
  },
  inputGroup: {
    marginBottom: Spacing.three,
  },
  inputLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: Spacing.two,
  },
  textInput: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    color: Colors.textPrimary,
    fontSize: 14,
    backgroundColor: Colors.surface,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: 11,
    marginTop: Spacing.one,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  cancelButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  saveButton: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
  },
  saveButtonText: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: "600",
  },
  errorTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginTop: Spacing.three,
  },
  errorMessage: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
    marginTop: Spacing.two,
  },
  backButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    marginTop: Spacing.four,
  },
  backButtonText: {
    color: Colors.surface,
    fontWeight: "600",
  },
});
