import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type ViewProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Spacing } from "@/constants/theme";

type BaseScreenContainerProps = {
  children: React.ReactNode;
};

type ScrollableScreenProps = BaseScreenContainerProps &
  Omit<ScrollViewProps, "children" | "contentContainerStyle"> & {
    scrollable?: true;
    style?: ScrollViewProps["contentContainerStyle"];
  };

type NonScrollableScreenProps = BaseScreenContainerProps &
  Omit<ViewProps, "children" | "style"> & {
    scrollable: false;
    style?: ViewProps["style"];
  };

type ScreenContainerProps = ScrollableScreenProps | NonScrollableScreenProps;

export function ScreenContainer(props: ScreenContainerProps) {
  const { children, scrollable = true, style, ...rest } = props;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {scrollable ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, style]}
          showsVerticalScrollIndicator={false}
          {...(rest as ScrollViewProps)}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, style]} {...(rest as ViewProps)}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
  },
});
