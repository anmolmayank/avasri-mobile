import { View, type ViewProps } from "react-native";

import { Colors, type ThemeColor } from "@/constants/theme";

type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

export function ThemedView({
  style,
  type = "background",
  ...otherProps
}: ThemedViewProps) {
  const backgroundColor =
    type === "backgroundElement"
      ? Colors.surface
      : type === "backgroundSelected"
        ? Colors.surfaceSecondary
        : type === "text"
          ? Colors.textPrimary
          : Colors[type];

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
