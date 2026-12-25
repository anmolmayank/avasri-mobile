import { DefaultTheme, Stack, ThemeProvider } from "expo-router";

import { Colors } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/features/auth/context/auth-context";
import { SafeAreaProvider } from "react-native-safe-area-context";
/**
 * Avasri navigation theme.
 */
const AvasriNavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.textPrimary,
    border: Colors.border,
  },
};

/**
 * Centralized route protection.
 *
 * Each route is accessible only when its corresponding
 * authentication and membership conditions are satisfied.
 */
function RootNavigator() {
  const { isLoading, isAuthenticated, selectedMembership } = useAuth();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: Colors.background,
        },
      }}
    >
      {/* Always accessible: decides where the user should go. */}
      <Stack.Screen name="index" />

      {/* Available only when the user is signed out. */}
      <Stack.Protected guard={!isLoading && !isAuthenticated}>
        <Stack.Screen name="(auth)/login" />
      </Stack.Protected>

      {/* Available when authenticated, but no property is selected. */}
      <Stack.Protected
        guard={!isLoading && isAuthenticated && selectedMembership === null}
      >
        <Stack.Screen name="(auth)/select-property" />
      </Stack.Protected>

      {/* Owner workspace requires an active Owner membership. */}
      <Stack.Protected
        guard={
          !isLoading && isAuthenticated && selectedMembership?.role === "owner"
        }
      >
        <Stack.Screen name="owner" />
      </Stack.Protected>

      {/* Tenant workspace requires an active Tenant membership. */}
      <Stack.Protected
        guard={
          !isLoading && isAuthenticated && selectedMembership?.role === "tenant"
        }
      >
        <Stack.Screen name="tenant" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={AvasriNavigationTheme}>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
