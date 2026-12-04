import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

type FolderCardProps = {
  name: string;
  description?: string;
  count: number;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
};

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
      <View style={[styles.iconContainer, { backgroundColor: colors.primary + "20" }]}>
        <Feather name="folder" size={22} color={colors.primary} />
      </View>
      <Text numberOfLines={1} style={[styles.name, { color: colors.foreground }]}>
        {name}
      </Text>
      {!!description && (
        <Text numberOfLines={1} style={[styles.description, { color: colors.mutedForeground }]}>
          {description}
        </Text>
      )}
      <View style={styles.footer}>
        <Text numberOfLines={1} style={[styles.count, { color: colors.mutedForeground }]}>
          {quantidade}
        </Text>
        {onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 142,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    justifyContent: "space-between",
    gap: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  description: {
    marginTop: -6,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  count: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
