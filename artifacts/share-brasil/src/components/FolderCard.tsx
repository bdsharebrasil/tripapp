import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";

type FolderCardProps = {
  name: string;
  description?: string;
  count: number;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
};

function IconePasta() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.pasta}
    >
      <View style={styles.aba} />
      <View style={styles.corpoSombra}>
        <View style={styles.corpo}>
          <LinearGradient colors={["#19a8df", "#078ac5"]} style={StyleSheet.absoluteFill} />
        </View>
      </View>
      <View style={styles.frente}>
        <LinearGradient colors={["#25b1e8", "#0b96d0"]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.folha} />
    </View>
  );
}

export function FolderCard({
  name,
  description,
  count,
  style,
  onPress,
}: FolderCardProps) {
  const colors = useColors();
  const quantidade = `${count} ${count === 1 ? "lançamento" : "lançamentos"}`;

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${name}${description ? ` ${description}` : ""}, ${quantidade}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
        pressed && styles.pressed,
      ]}
    >
      <IconePasta />
      <Text numberOfLines={1} style={[styles.name, { color: colors.foreground }]}>
        {name}
      </Text>
      {!!description && (
        <Text numberOfLines={1} style={[styles.description, { color: colors.mutedForeground }]}>
          {description}
        </Text>
      )}
      <Text numberOfLines={1} style={[styles.count, { color: colors.mutedForeground }]}>
        {quantidade}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 158,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pasta: {
    width: 58,
    height: 52,
  },
  aba: {
    position: "absolute",
    left: 2,
    top: 0,
    width: 27,
    height: 15,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    backgroundColor: "#159bd3",
  },
  corpoSombra: {
    position: "absolute",
    left: 0,
    bottom: 2,
    width: 58,
    height: 39,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  corpo: {
    flex: 1,
    overflow: "hidden",
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  frente: {
    position: "absolute",
    left: 6,
    bottom: 7,
    width: 49,
    height: 29,
    overflow: "hidden",
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  },
  folha: {
    position: "absolute",
    left: 15,
    top: 7,
    width: 40,
    height: 8,
    borderRadius: 2,
    backgroundColor: "#3db7e7",
    opacity: 0.9,
  },
  name: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    maxWidth: "100%",
  },
  description: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    maxWidth: "100%",
  },
  count: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
