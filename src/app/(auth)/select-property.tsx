import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/layout/screen-container";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";
import type { UserMembership } from "@/features/auth/types/auth.types";

export default function SelectPropertyScreen() {
  const { user, logout, selectMembership } = useAuth();

  const [selectedMembershipId, setSelectedMembershipId] = useState<
    string | null
  >(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const activeMemberships =
    user?.memberships.filter((membership) => membership.status === "active") ??
    [];

  /**
   * Save the selected property and navigate
   * to the corresponding workspace.
   */
  const handleSelectProperty = async (membership: UserMembership) => {
    try {
      setSelectedMembershipId(membership.membershipId);
      setSelectionError(null);

      await selectMembership(membership);

      if (membership.role === "owner") {
        router.replace("/owner");
      } else {
        router.replace("/tenant");
      }
    } catch {
      setSelectionError("Unable to select this property. Please try again.");
      setSelectedMembershipId(null);
    }
  };

  if (!user) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.center}>
          <Text style={styles.description}>
            Your session is unavailable. Please sign in again.
          </Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace("/login")}
          >
            <Text style={styles.primaryButtonText}>Go to Login</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>AVASRI WORKSPACE</Text>
        <Text style={styles.title}>Select a property</Text>
        <Text style={styles.description}>
          Welcome, {user.name}. Choose a property to continue.
        </Text>
      </View>

      <View style={styles.membershipList}>
        {activeMemberships.map((membership) => {
          const isSelecting = selectedMembershipId === membership.membershipId;

          return (
            <Pressable
              key={membership.membershipId}
              accessibilityRole="button"
              accessibilityLabel={`${membership.propertyName}, ${membership.role}`}
              disabled={selectedMembershipId !== null}
              onPress={() => void handleSelectProperty(membership)}
              style={({ pressed }) => [
                styles.membershipCard,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.propertyIcon}>
                <Text style={styles.propertyIconText}>
                  {membership.propertyName.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.membershipDetails}>
                <Text style={styles.propertyName}>
                  {membership.propertyName}
                </Text>

                <Text style={styles.roleLabel}>
                  {membership.role === "owner" ? "Owner" : "Tenant"} workspace
                </Text>
              </View>

              {isSelecting ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <Text style={styles.arrow}>›</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {activeMemberships.length === 0 && (
        <Text style={styles.errorText}>
          No active property memberships were found for your account.
        </Text>
      )}

      {selectionError && (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {selectionError}
        </Text>
      )}

      <Pressable
        onPress={() => void logout().then(() => router.replace("/login"))}
        style={styles.logoutButton}
      >
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.five,
    gap: Spacing.two,
  },
  eyebrow: {
    color: Colors.primaryLight,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: "700",
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  membershipList: {
    gap: Spacing.three,
  },
  membershipCard: {
    minHeight: 88,
    padding: Spacing.three,
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.large,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  cardPressed: {
    opacity: 0.8,
  },
  propertyIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  propertyIconText: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: "700",
  },
  membershipDetails: {
    flex: 1,
    gap: Spacing.one,
  },
  propertyName: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  roleLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  arrow: {
    color: Colors.primary,
    fontSize: 28,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginTop: Spacing.three,
  },
  logoutButton: {
    alignSelf: "center",
    marginTop: Spacing.five,
    padding: Spacing.three,
  },
  logoutText: {
    color: Colors.primary,
    fontWeight: "600",
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    marginTop: Spacing.three,
  },
  primaryButtonText: {
    color: Colors.surface,
    fontWeight: "600",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
