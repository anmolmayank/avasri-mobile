import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { ScreenContainer } from "./screen-container";

type ScreenPlaceholderProps = {
  title: string;
  subtitle: string;
  description: string;
};

export function ScreenPlaceholder({
  title,
  subtitle,
  description,
}: ScreenPlaceholderProps) {
  return (
    <ScreenContainer>
      <View style={styles.header}>
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>

        <ThemedText type="title">{title}</ThemedText>
      </View>

      <View style={styles.card}>
        <ThemedText type="subtitle">Coming soon</ThemedText>

        <ThemedText themeColor="textSecondary">{description}</ThemedText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
