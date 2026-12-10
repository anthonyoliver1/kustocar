import { Stack } from "expo-router";
import { SymbolView, type AndroidSymbol } from "expo-symbols";
import type { ComponentProps } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";

import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

type ScreenActionProps = {
  label: string;
  /** Android: Material Symbol do FAB (nome em snake_case, ex.: 'file_export'). */
  icon: AndroidSymbol;
  /** iOS: SF Symbol do botão no cabeçalho. */
  iosIcon:NonNullable<ComponentProps<typeof Stack.Toolbar.Button>["icon"]>;
  onPress: () => void;
  /** Android: recolhe o FAB para só o ícone (a tela liga ao rolar). */
  collapsed?: boolean;
};

export function ScreenAction({
  label,
  icon,
  iosIcon,
  onPress,
  collapsed = false,
}: ScreenActionProps) {
  const { colors } = useTheme();

  if (Platform.OS === "ios") {
    return (
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon={iosIcon}
          accessibilityLabel={label}
          onPress={onPress}
        >
          {label}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        collapsed && styles.fabCollapsed,
        { backgroundColor: colors.primarySoft },
        pressed && styles.pressed,
      ]}
    >
      <SymbolView
        name={{ android: icon }}
        size={24}
        tintColor={colors.primary}
      />
      {collapsed ? null : (
        <Text variant="label" color="primary">
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: spacing.lg,
    bottom: spacing.lg,
    minHeight: 56,
    minWidth: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.button,
    elevation: 3,
  },
  fabCollapsed: {
    paddingHorizontal: 0,
  },
  pressed: {
    opacity: 0.8,
  },
});
