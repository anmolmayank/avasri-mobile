import { StyleSheet, Text, type TextProps } from "react-native";

import { Colors, Fonts, type ThemeColor } from "@/constants/theme";

type ThemedTextProps = TextProps & {
  type?:
    | "default"
    | "title"
    | "small"
    | "smallBold"
    | "subtitle"
    | "link"
    | "linkPrimary"
    | "code";
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = "default",
  themeColor,
  ...rest
}: ThemedTextProps) {
  const textColor =
    !themeColor || themeColor === "text"
      ? Colors.textPrimary
      : themeColor === "backgroundElement"
        ? Colors.surface
        : themeColor === "backgroundSelected"
          ? Colors.surfaceSecondary
          : Colors[themeColor];

  return <Text style={[{ color: textColor }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "500",
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "600",
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  link: {
    fontSize: 14,
    lineHeight: 22,
    textDecorationLine: "underline",
  },
  linkPrimary: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.primaryLight,
    fontWeight: "600",
  },
  code: {
    fontFamily: Fonts?.mono,
    fontSize: 12,
    fontWeight: "500",
  },
});
