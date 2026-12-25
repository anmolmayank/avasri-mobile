import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { BrandHeader } from "@/components/branding/brand-header";
import { ScreenContainer } from "@/components/layout/screen-container";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useAuth } from "@/features/auth/context/auth-context";

export default function LoginScreen() {
  const { login, selectMembership, isLoading, error } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [membershipMessage, setMembershipMessage] = useState<string | null>(
    null,
  );

  const validateForm = (): boolean => {
    if (!email.trim()) {
      setFormError("Please enter your email address.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Please enter a valid email address.");
      return false;
    }

    if (!password) {
      setFormError("Please enter your password.");
      return false;
    }

    setFormError(null);
    return true;
  };

  const handleLogin = async (): Promise<void> => {
    setMembershipMessage(null);

    if (!validateForm()) {
      return;
    }

    try {
      const authenticatedUser = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      const activeMemberships = authenticatedUser.memberships.filter(
        (membership) => membership.status === "active",
      );

      if (activeMemberships.length === 0) {
        setMembershipMessage(
          "No active property membership was found. Please contact your property administrator.",
        );
        return;
      }

      if (activeMemberships.length > 1) {
        router.replace("/select-property");
        return;
      }

      const membership = activeMemberships[0];

      await selectMembership(membership);

      if (membership.role === "owner") {
        router.replace("/owner");
      } else {
        router.replace("/tenant");
      }
    } catch {
      // The AuthProvider manages and exposes authentication errors.
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.content}>
          <View style={styles.brandSection}>
            <BrandHeader />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.heading}>Welcome back</Text>

            <Text style={styles.description}>
              Sign in to access your property workspace.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email address</Text>

              <TextInput
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setFormError(null);
                  setMembershipMessage(null);
                }}
                placeholder="Enter your email"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                style={styles.input}
                editable={!isLoading}
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>

              <TextInput
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setFormError(null);
                  setMembershipMessage(null);
                }}
                placeholder="Enter your password"
                placeholderTextColor={Colors.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                style={styles.input}
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
              />
            </View>

            {(formError || error) && (
              <Text style={styles.errorText}>{formError || error}</Text>
            )}

            {membershipMessage && (
              <Text style={styles.infoText}>{membershipMessage}</Text>
            )}

            <Pressable
              onPress={() => void handleLogin()}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              style={({ pressed }) => [
                styles.loginButton,
                pressed && !isLoading && styles.buttonPressed,
                isLoading && styles.buttonDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.surface} />
              ) : (
                <Text style={styles.loginButtonText}>Sign In</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.footer}>
            © {new Date().getFullYear()} Avasri. All rights reserved.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: Spacing.five,
  },
  brandSection: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.six,
  },
  formSection: {
    width: "100%",
    gap: Spacing.three,
  },
  heading: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: "700",
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: Spacing.two,
  },
  inputGroup: {
    gap: Spacing.two,
  },
  label: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.medium,
    backgroundColor: Colors.surface,
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.three,
    fontSize: 15,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
  },
  infoText: {
    color: Colors.primary,
    fontSize: 13,
    lineHeight: 19,
  },
  loginButton: {
    minHeight: 52,
    backgroundColor: Colors.primary,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.two,
  },
  loginButtonText: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: "600",
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  footer: {
    color: Colors.textSecondary,
    textAlign: "center",
    fontSize: 12,
    marginTop: Spacing.six,
  },
});
