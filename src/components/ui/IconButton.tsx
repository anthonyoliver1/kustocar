import { Pressable, StyleSheet } from "react-native";

import { Icon, type IconName } from "@/components/ui/Icon";
import { minTouchSize, radius, type ColorToken } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

type IconButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  color?: ColorToken;
  /** outlined: quadrado com borda e fundo de cartão, como o botão de Ajustes do Início. */
  variant?: "plain" | "outlined";
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  color = "primary",
  variant = "plain",
}: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "outlined" && [
          styles.outlined,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ],
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={24} color={colors[color]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: minTouchSize,
    minHeight: minTouchSize,
    alignItems: "center",
    justifyContent: "center",
  },
  outlined: {
    borderRadius: radius.field,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.6,
  },
});
