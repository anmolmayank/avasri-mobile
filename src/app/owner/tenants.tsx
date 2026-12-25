import { ScreenContainer } from "@/components/layout/screen-container";
import { AppIcon } from "@/components/ui/app-icon";
import { Colors, Radius, Spacing } from "@/constants/theme";
import {
  ownerDashboardService,
  type OwnerDashboardTenant,
} from "@/features/owner/services/owner-dashboard.service";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export default function OwnerTenantsScreen() {
  const [tenants, setTenants] = useState<OwnerDashboardTenant[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Retrieve tenant records for the currently selected property.
  const loadTenants = useCallback(async () => {
    try {
      setError(null);

      const data = await ownerDashboardService.getTenants();

      setTenants(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load tenant information.",
      );
    }
  }, []);

  // Initial screen load.
  useEffect(() => {
    const initialize = async () => {
      setIsLoading(true);
      await loadTenants();
      setIsLoading(false);
    };

    void initialize();
  }, [loadTenants]);

  // Pull-to-refresh handler.
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadTenants();
    setIsRefreshing(false);
  }, [loadTenants]);

  // Search by tenant name or apartment number.
  const filteredTenants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return tenants;
    }

    return tenants.filter((tenant) => {
      return (
        tenant.tenantName.toLowerCase().includes(query) ||
        tenant.apartmentNumber.toLowerCase().includes(query)
      );
    });
  }, [tenants, searchQuery]);

  // Calculate summary values from the complete tenant list.
  const totalMonthlyRent = useMemo(() => {
    return tenants.reduce(
      (total, tenant) => total + (Number(tenant.monthlyRent) || 0),
      0,
    );
  }, [tenants]);

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading tenants...</Text>
      </ScreenContainer>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenContainer
        scrollable
        style={styles.scrollContent}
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
          <View>
            <Text style={styles.eyebrow}>PROPERTY MANAGEMENT</Text>
            <Text style={styles.title}>Tenants</Text>
            <Text style={styles.subtitle}>
              Manage tenants in your property.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <AppIcon name="users" size={24} color={Colors.primary} />
          </View>
        </View>

        {/* Summary cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <AppIcon name="users" size={19} color={Colors.primary} />
            </View>

            <Text style={styles.summaryValue}>{tenants.length}</Text>
            <Text style={styles.summaryLabel}>Total tenants</Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <AppIcon name="indian-rupee" size={19} color={Colors.primary} />
            </View>

            <Text style={styles.summaryValue}>
              {currencyFormatter.format(totalMonthlyRent)}
            </Text>
            <Text style={styles.summaryLabel}>Monthly rental amount</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tenant or apartment..."
            placeholderTextColor={Colors.textSecondary}
            style={styles.searchInput}
            autoCapitalize="none"
            returnKeyType="search"
          />

          {searchQuery.length > 0 && (
            <Text onPress={() => setSearchQuery("")} style={styles.clearSearch}>
              Clear
            </Text>
          )}
        </View>

        {/* Tenant list heading */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tenant directory</Text>
          <Text style={styles.resultCount}>{filteredTenants.length} found</Text>
        </View>

        {/* Error state */}
        {error && (
          <View style={styles.errorCard}>
            <AppIcon name="alert-circle" size={22} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text
              style={styles.retryText}
              onPress={() => {
                setIsLoading(true);
                void loadTenants().finally(() => setIsLoading(false));
              }}
            >
              Retry
            </Text>
          </View>
        )}

        {/* Tenant cards */}
        {!error && filteredTenants.length > 0 && (
          <View style={styles.tenantList}>
            {filteredTenants.map((tenant) => (
              <Pressable
                key={tenant._id}
                style={styles.tenantCard}
                onPress={() =>
                  router.push({
                    pathname: "/owner/tenant/[tenantId]",
                    params: { tenantId: tenant._id },
                  })
                }
              >
                <View style={styles.tenantTopRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {tenant.tenantName?.charAt(0).toUpperCase() || "T"}
                    </Text>
                  </View>

                  <View style={styles.tenantInfo}>
                    <Text style={styles.tenantName}>{tenant.tenantName}</Text>
                    <Text style={styles.apartmentNumber}>
                      Apartment {tenant.apartmentNumber}
                    </Text>
                  </View>

                  <View style={styles.apartmentIcon}>
                    <AppIcon name="house" size={19} color={Colors.primary} />
                  </View>
                </View>

                <View style={styles.tenantDivider} />

                <View style={styles.tenantBottomRow}>
                  <View>
                    <Text style={styles.detailLabel}>Monthly rent</Text>
                    <Text style={styles.rentValue}>
                      {currencyFormatter.format(
                        Number(tenant.monthlyRent) || 0,
                      )}
                    </Text>
                  </View>

                  <View style={styles.agreementContainer}>
                    <AppIcon
                      name="file-text"
                      size={16}
                      color={
                        tenant.rentalAgreement
                          ? Colors.success
                          : Colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.agreementText,
                        tenant.rentalAgreement
                          ? styles.agreementAvailable
                          : styles.agreementMissing,
                      ]}
                    >
                      {tenant.rentalAgreement
                        ? "Agreement available"
                        : "No agreement"}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {/* Empty state */}
        {!error && filteredTenants.length === 0 && (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <AppIcon name="users" size={30} color={Colors.primary} />
            </View>

            <Text style={styles.emptyTitle}>
              {searchQuery ? "No tenants found" : "No tenants yet"}
            </Text>

            <Text style={styles.emptyDescription}>
              {searchQuery
                ? "Try searching with a different name or apartment number."
                : "Tenant records for this property will appear here."}
            </Text>
          </View>
        )}
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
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
    marginTop: Spacing.two,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.four,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: Colors.primaryLight,
    marginBottom: Spacing.one,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryContainer: {
    flexDirection: "row",
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.three,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.two,
  },
  summaryValue: {
    fontSize: 19,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  summaryLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.four,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: Colors.textPrimary,
    fontSize: 13,
  },
  clearSearch: {
    color: Colors.primaryLight,
    fontSize: 12,
    fontWeight: "600",
    paddingLeft: Spacing.two,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  resultCount: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  tenantList: {
    gap: Spacing.two,
  },
  tenantCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
  },
  tenantTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.primary,
  },
  tenantInfo: {
    flex: 1,
    marginLeft: Spacing.two,
  },
  tenantName: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  apartmentNumber: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  apartmentIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.small,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  tenantDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.three,
  },
  tenantBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
  },
  detailLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  rentValue: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginTop: 3,
  },
  agreementContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },
  agreementText: {
    fontSize: 10,
    fontWeight: "600",
  },
  agreementAvailable: {
    color: Colors.success,
  },
  agreementMissing: {
    color: Colors.textSecondary,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.three,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    color: Colors.textSecondary,
    marginTop: Spacing.two,
  },
  errorCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  errorText: {
    fontSize: 13,
    color: Colors.textPrimary,
  },
  retryText: {
    color: Colors.primaryLight,
    fontSize: 13,
    fontWeight: "700",
  },
});
