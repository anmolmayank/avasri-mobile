import { Redirect } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";

export default function Index() {
  const { user, isLoading, error, selectedMembership, refreshSession } =
    useAuth();

  /**
   * Wait until SecureStore and the backend session
   * validation have completed.
   */
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.message}>Restoring your session...</Text>
      </View>
    );
  }

  /**
   * Do not force logout when session restoration fails
   * because of a network or server error.
   *
   * Let the user retry session restoration.
   */
  if (error && !user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Unable to connect</Text>

        <Text style={styles.message}>{error}</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => void refreshSession()}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  // No authenticated user: open Login.
  if (!user) {
    return <Redirect href="/login" />;
  }

  // Authenticated, but no property has been selected.
  if (!selectedMembership) {
    return <Redirect href="/select-property" />;
  }

  // Restore the correct workspace based on property membership.
  if (selectedMembership.role === "owner") {
    return <Redirect href="/owner" />;
  }

  return <Redirect href="/tenant" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  message: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    marginTop: Spacing.three,
    lineHeight: 21,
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
    fontSize: 15,
    fontWeight: "600",
  },
});
