import { Image, StyleSheet, View } from "react-native";

export function BrandHeader() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../../assets/images/splash-icon.png")}
        style={styles.logo}
        resizeMode="contain"
        accessible
        accessibilityLabel="Avasri - From land to living"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  logo: {
    width: 260,
    height: 65,
    maxWidth: "85%",
  },
});
