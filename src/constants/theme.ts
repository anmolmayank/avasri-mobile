import { Platform } from "react-native";

/**
 * Avasri brand palette.
 * Values are aligned with the existing Avasri Web theme.
 */
export const Colors = {
  primary: "#0E3B2E",
  primaryLight: "#1F7A4C",
  primaryDark: "#082B21",
  sage: "#A8D5A1",

  background: "#F3F8F4",
  surface: "#FFFFFF",
  surfaceSecondary: "#E7EEE5",

  textPrimary: "#17352B",
  textSecondary: "#59665F",

  border: "#DCE7DF",
  success: "#1F7A4C",
  error: "#D14343",
  warning: "#D99A32",
} as const;

/**
 * Supported theme colors.
 *
 * Legacy aliases are temporarily retained for Expo starter
 * components that we will remove or refactor later.
 */
export type ThemeColor =
  | keyof typeof Colors
  | "text"
  | "backgroundElement"
  | "backgroundSelected";

/**
 * Typography configuration.
 */
export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
});

/**
 * Consistent spacing scale.
 */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
  seven: 64,
} as const;

/**
 * Common UI dimensions.
 */
export const Radius = {
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 24,
} as const;
