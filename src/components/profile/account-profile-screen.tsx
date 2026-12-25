import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";

import { ScreenContainer } from "@/components/layout/screen-container";
import { AppIcon } from "@/components/ui/app-icon";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";

/**
 * Converts backend status values such as:
 * active, in_progress, pending
 * into user-friendly labels.
 */
const formatStatus = (value?: string | null): string => {
  if (!value) return "Not available";

  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

export function AccountProfileScreen() {
  const { user, selectedMembership, logout } = useAuth();

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  /**
   * Clears the authenticated session and returns to
   * the application entry route.
   *
   * AuthContext handles JWT and property selection cleanup.
   */
  const handleLogout = async () => {
    if (isSigningOut) return;

    try {
      setIsSigningOut(true);
      setLogoutError(null);

      await logout();

      router.replace("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to sign out. Please try again.",
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  // Generate initials for the profile avatar.
  const initials = user?.name
    ? user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("")
    : "A";

  const membershipRole = selectedMembership?.role
    ? formatStatus(selectedMembership.role)
    : "Not available";

  return (
    <ScreenContainer
      scrollable
      style={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Screen heading */}
      <Text style={styles.heading}>My Profile</Text>
      <Text style={styles.subtitle}>
        Your account and property membership information.
      </Text>

      {/* User identity */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <Text style={styles.userName}>{user?.name ?? "Avasri User"}</Text>

        <Text style={styles.email}>{user?.email ?? "Email not available"}</Text>

        <View style={styles.accountStatusBadge}>
          <View style={styles.statusIndicator} />
          <Text style={styles.accountStatusText}>
            {formatStatus(user?.accountStatus)}
          </Text>
        </View>
      </View>

      {/* Property membership information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Property membership</Text>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="building-2" size={20} />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Selected property</Text>
            <Text style={styles.infoValue}>
              {selectedMembership?.propertyName ?? "Not selected"}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="user-round" size={20} />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Workspace role</Text>
            <Text style={styles.infoValue}>{membershipRole}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="check-circle-2" size={20} />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Membership status</Text>
            <Text style={styles.infoValue}>
              {formatStatus(selectedMembership?.status)}
            </Text>
          </View>
        </View>
      </View>

      {/* Account information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account information</Text>

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="shield-check" size={20} />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Account status</Text>
            <Text style={styles.infoValue}>
              {formatStatus(user?.accountStatus)}
            </Text>
          </View>
        </View>
      </View>

      {/* Logout */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account actions</Text>

        {logoutError ? (
          <Text style={styles.errorText}>{logoutError}</Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log out of Avasri"
          accessibilityState={{ disabled: isSigningOut, busy: isSigningOut }}
          disabled={isSigningOut}
          onPress={handleLogout}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.logoutButtonPressed,
            isSigningOut && styles.disabledButton,
          ]}
        >
          {isSigningOut ? (
            <ActivityIndicator color={Colors.error} />
          ) : (
            <>
              <AppIcon name="log-out" size={20} color={Colors.error} />
              <Text style={styles.logoutText}>Log out</Text>
            </>
          )}
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.seven,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
    marginBottom: Spacing.four,
  },
  profileCard: {
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.three,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "700",
    color: Colors.primary,
  },
  userName: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  email: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: Spacing.one,
  },
  accountStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radius.large,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginTop: Spacing.three,
    gap: Spacing.two,
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  accountStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
  section: {
    marginTop: Spacing.four,
    backgroundColor: Colors.surface,
    borderRadius: Radius.large,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: Spacing.three,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.two,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: Spacing.three,
  },
  infoLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: 3,
  },
  logoutButton: {
    minHeight: 48,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  logoutButtonPressed: {
    opacity: 0.7,
  },
  disabledButton: {
    opacity: 0.6,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.error,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginBottom: Spacing.two,
  },
});
