import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { Icon, Toque } from "@/src/components/ui";

type Phase = "idle" | "confirm" | "deleting" | "deleted";

export type DeleteButtonProps = {
  onDelete: () => void | Promise<void>;
  accessibilityLabel: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Botão de exclusão React Native com confirmação inline e estado assíncrono. */
export function DeleteButton({
  onDelete,
  accessibilityLabel,
  disabled = false,
  style,
}: DeleteButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const running = useRef(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const confirm = async () => {
    if (running.current) return;
    running.current = true;
    setPhase("deleting");
    try {
      await onDelete();
      setPhase("deleted");
      resetTimer.current = setTimeout(() => setPhase("idle"), 1400);
    } catch {
      setPhase("idle");
    } finally {
      running.current = false;
    }
  };

  const stopAnd = (action: () => void) => (event: { stopPropagation?: () => void }) => {
    event.stopPropagation?.();
    action();
  };

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.track, style]}
      layout={LinearTransition.springify().damping(20).stiffness(320)}
    >
      {phase === "idle" && (
        <Toque
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          disabled={disabled}
          onPress={stopAnd(() => setPhase("confirm"))}
          style={styles.bin}
        >
          <Icon name="trash-2" size={17} color="#F87171" />
        </Toque>
      )}
      {phase === "confirm" && (
        <View style={styles.confirmRow}>
          <Toque
            accessibilityRole="button"
            accessibilityLabel="Cancelar exclusão"
            onPress={stopAnd(() => setPhase("idle"))}
            style={styles.cancel}
          >
            <Icon name="x" size={16} color="#AAB6C9" />
          </Toque>
          <Toque
            accessibilityRole="button"
            accessibilityLabel="Confirmar exclusão"
            disabled={disabled}
            onPress={stopAnd(() => void confirm())}
            style={styles.confirm}
          >
            <Icon name="check" size={16} color="#FFFFFF" />
          </Toque>
        </View>
      )}
      {phase === "deleting" && (
        <View style={styles.status} accessibilityLabel="Excluindo">
          <ActivityIndicator size="small" color="#F87171" />
        </View>
      )}
      {phase === "deleted" && (
        <View style={styles.deleted} accessibilityLabel="Excluído">
          <Icon name="check" size={16} color="#86EFAC" />
          <Text style={styles.deletedText}>Excluído</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = {
  track: {
    minWidth: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "rgba(248,113,113,0.10)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.24)",
    overflow: "hidden",
  } satisfies ViewStyle,
  bin: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
  } satisfies ViewStyle,
  confirmRow: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 3,
  } satisfies ViewStyle,
  cancel: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.08)",
  } satisfies ViewStyle,
  confirm: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "#DC2626",
  } satisfies ViewStyle,
  status: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  } satisfies ViewStyle,
  deleted: {
    minWidth: 94,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 9,
  } satisfies ViewStyle,
  deletedText: {
    color: "#86EFAC",
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  } satisfies TextStyle,
};
