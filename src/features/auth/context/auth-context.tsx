import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  AuthenticatedUser,
  LoginCredentials,
  UserMembership,
} from "../types/auth.types";

import { ApiError } from "@/services/api/api-error";
import { authService } from "@/services/auth/auth-service";
import {
  getAccessToken,
  getSelectedPropertyId,
  removeSelectedPropertyId,
  saveSelectedPropertyId,
} from "@/services/storage/secure-storage";

/**
 * Authentication context contract.
 */
interface AuthContextValue {
  user: AuthenticatedUser | null;
  selectedMembership: UserMembership | null;

  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  login: (credentials: LoginCredentials) => Promise<AuthenticatedUser>;
  selectMembership: (membership: UserMembership) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Load the existing session and validate the selected property.
 *
 * This function does not update React state. It only reads
 * secure storage and communicates with the authentication API.
 */
async function loadSession(): Promise<{
  user: AuthenticatedUser | null;
  selectedMembership: UserMembership | null;
}> {
  const token = await getAccessToken();

  if (!token) {
    await removeSelectedPropertyId();

    return {
      user: null,
      selectedMembership: null,
    };
  }

  // Validate the JWT against the backend.
  const currentUser = await authService.getCurrentUser();

  // Restore the previously selected property.
  const selectedPropertyId = await getSelectedPropertyId();

  const selectedMembership =
    currentUser.memberships.find(
      (membership) =>
        membership.propertyId === selectedPropertyId &&
        membership.status === "active",
    ) ?? null;

  // Clear a property selection that is no longer valid.
  if (selectedPropertyId && !selectedMembership) {
    await removeSelectedPropertyId();
  }

  return {
    user: currentUser,
    selectedMembership,
  };
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);

  const [selectedMembership, setSelectedMembership] =
    useState<UserMembership | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Restore or explicitly refresh the authenticated session.
   */
  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const session = await loadSession();

      setUser(session.user);
      setSelectedMembership(session.selectedMembership);
    } catch (err) {
      setUser(null);
      setSelectedMembership(null);

      if (
        err instanceof ApiError &&
        (err.statusCode === 401 || err.statusCode === 403)
      ) {
        await authService.logout();
      } else {
        // Preserve the token if the backend is temporarily unavailable.
        setError(
          err instanceof Error
            ? err.message
            : "Unable to restore your session.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Restore the session when the application starts.
   *
   * State updates happen after asynchronous operations complete,
   * avoiding synchronous state updates inside the effect.
   */
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const session = await loadSession();

        if (isMounted) {
          setUser(session.user);
          setSelectedMembership(session.selectedMembership);
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        setUser(null);
        setSelectedMembership(null);

        if (
          err instanceof ApiError &&
          (err.statusCode === 401 || err.statusCode === 403)
        ) {
          await authService.logout();
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to restore your session.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Authenticate an Owner or Tenant.
   */
  const login = useCallback(
    async (credentials: LoginCredentials): Promise<AuthenticatedUser> => {
      setIsLoading(true);
      setError(null);

      try {
        const authenticatedUser = await authService.login(credentials);

        setUser(authenticatedUser);
        setSelectedMembership(null);

        return authenticatedUser;
      } catch (err) {
        setUser(null);
        setSelectedMembership(null);

        const message =
          err instanceof Error
            ? err.message
            : "Login failed. Please try again.";

        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /**
   * Select an active property membership.
   *
   * The membership must belong to the authenticated user.
   */
  const selectMembership = useCallback(
    async (membership: UserMembership): Promise<void> => {
      if (!user) {
        throw new Error("Please sign in before selecting a property.");
      }

      const validMembership = user.memberships.find(
        (item) =>
          item.membershipId === membership.membershipId &&
          item.propertyId === membership.propertyId &&
          item.status === "active",
      );

      if (!validMembership) {
        throw new Error("This property membership is not available.");
      }

      await saveSelectedPropertyId(validMembership.propertyId);

      setSelectedMembership(validMembership);
    },
    [user],
  );

  /**
   * Clear the authentication session.
   */
  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await authService.logout();
    } finally {
      setUser(null);
      setSelectedMembership(null);
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      selectedMembership,
      isLoading,
      isAuthenticated: Boolean(user),
      error,
      login,
      selectMembership,
      logout,
      refreshSession,
    }),
    [
      user,
      selectedMembership,
      isLoading,
      error,
      login,
      selectMembership,
      logout,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Custom hook for accessing authentication state.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
