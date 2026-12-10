import type { TextStyle } from "react-native";

export const colors = {
  light: {
    bg: "#F4F6F8",
    /** bg translúcido: fundo do cabeçalho das abas antes do iOS 26 (sem Liquid Glass). */
    bgTranslucent: "rgba(244, 246, 248, 0.8)",
    surface: "#FFFFFF",
    surface2: "#EEF1F4",
    border: "#E1E5EA",
    text: "#11151B",
    textMuted: "#596270",
    primary: "#1A4FE0",
    onPrimary: "#FFFFFF",
    primarySoft: "#E3EBFF",
    warning: "#B54A00",
    warningSoft: "#FFEEDD",
    success: "#0C7444",
    successSoft: "#DDF5E8",
    danger: "#C62828",
    catFuel: "#1A4FE0",
    catCharge: "#2F9E44",
    catMaintenance: "#E8730A",
    catInsurance: "#0A9483",
    catTaxes: "#7A44E0",
    catOther: "#8A93A0",
  },
  dark: {
    bg: "#0D1015",
    bgTranslucent: "rgba(13, 16, 21, 0.5)",
    surface: "#161A21",
    surface2: "#1E232B",
    border: "#2A3039",
    text: "#ECEFF3",
    textMuted: "#9AA3AF",
    primary: "#6693FF",
    onPrimary: "#0A0F1C",
    primarySoft: "#13245A",
    warning: "#FF9A1F",
    warningSoft: "#3D2508",
    success: "#2FD27A",
    successSoft: "#0B3220",
    danger: "#FF6B6B",
    catFuel: "#6693FF",
    catCharge: "#51CF66",
    catMaintenance: "#FF9A1F",
    catInsurance: "#19D3BC",
    catTaxes: "#A070FF",
    catOther: "#6B7380",
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type ColorToken = keyof (typeof colors)["light"];
export type Colors = Record<ColorToken, string>;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  card: 18,
  button: 16,
  field: 14,
  chip: 999,
} as const;

export const minTouchSize = 44;

export const fonts = {
  interRegular: "Inter_400Regular",
  interMedium: "Inter_500Medium",
  interSemiBold: "Inter_600SemiBold",
  interBold: "Inter_700Bold",
  groteskSemiBold: "SpaceGrotesk_600SemiBold",
  groteskBold: "SpaceGrotesk_700Bold",
} as const;

export const typography = {
  title: {
    fontFamily: fonts.groteskBold,
    fontSize: 28,
    lineHeight: 34,
  },
  heading: {
    fontFamily: fonts.groteskSemiBold,
    fontSize: 20,
    lineHeight: 26,
  },
  body: {
    fontFamily: fonts.interRegular,
    fontSize: 16,
    lineHeight: 22,
  },
  label: {
    fontFamily: fonts.interSemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fonts.interMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  money: {
    fontFamily: fonts.groteskBold,
    fontSize: 24,
    lineHeight: 30,
    fontVariant: ["tabular-nums"],
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
