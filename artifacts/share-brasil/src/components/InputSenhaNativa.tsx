import React, { forwardRef } from "react";
import { TextInput, type TextInputProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Icon, Toque } from "@/src/components/ui";

type InputSenhaNativaProps = Omit<TextInputProps, "secureTextEntry"> & {
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
  corIcone?: string;
};

/** Campo de senha React Native com alternância acessível e feedback animado. */
export const InputSenhaNativa = forwardRef<
  React.ComponentRef<typeof TextInput>,
  InputSenhaNativaProps
>(
  function InputSenhaNativa(
    {
      visible,
      onVisibleChange,
      corIcone = "rgba(255,255,255,0.7)",
      editable = true,
      ...inputProps
    },
    ref,
  ) {
    const escala = useSharedValue(1);
    const estiloIcone = useAnimatedStyle(() => ({
      transform: [{ scale: escala.value }],
    }));

    const alternarVisibilidade = () => {
      escala.value = withSequence(
        withTiming(0.78, { duration: 80 }),
        withSpring(1, { damping: 12, stiffness: 360 }),
      );
      onVisibleChange(!visible);
    };

    return (
      <>
        <TextInput
          {...inputProps}
          ref={ref}
          editable={editable}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
        />
        <Toque
          onPress={alternarVisibilidade}
          hitSlop={12}
          disabled={!editable}
          accessibilityRole="button"
          accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"}
          accessibilityState={{ disabled: !editable, selected: visible }}
          style={{
            width: 32,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Animated.View style={estiloIcone}>
            <Icon
              name={visible ? "eye-off" : "eye"}
              size={21}
              color={corIcone}
            />
          </Animated.View>
        </Toque>
      </>
    );
  },
);

InputSenhaNativa.displayName = "InputSenhaNativa";
