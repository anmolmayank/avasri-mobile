import * as SecureStore from "expo-secure-store";
/**
 * Centralized storage keys.
 */
const STORAGE_KEYS = {
  ACCESS_TOKEN: "avasri_access_token",
  SELECTED_PROPERTY_ID: "avasri_selected_property_id",
} as const;

/**
 * Authentication token operations.
 */

export async function saveAccessToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEYS.ACCESS_TOKEN, token);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
}

export async function removeAccessToken(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.ACCESS_TOKEN);
}

/**
 * Selected property operations.
 *
 * Property selection determines the active Owner/Tenant workspace.
 */
export async function saveSelectedPropertyId(
  propertyId: string,
): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEYS.SELECTED_PROPERTY_ID, propertyId);
}

export async function getSelectedPropertyId(): Promise<string | null> {
  return SecureStore.getItemAsync(STORAGE_KEYS.SELECTED_PROPERTY_ID);
}

export async function removeSelectedPropertyId(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.SELECTED_PROPERTY_ID);
}
