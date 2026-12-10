import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { minTouchSize, radius, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

type DateFieldProps = {
  label: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  /** Mostra "Limpar" para campos opcionais. */
  optional?: boolean;
  mode?: "date" | "time";
  error?: string;
  /** "grouped": rótulo pequeno e valor sem caixa, para usar dentro de um FieldGroup. */
  variant?: "boxed" | "grouped";
};

/** Campo de data ou hora: no Android abre o seletor do sistema; no iOS mostra o calendário (ou a roda de horas) abaixo do campo. */
export function DateField({
  label,
  value,
  onChange,
  optional = false,
  mode = "date",
  error,
  variant = "boxed",
}: DateFieldProps) {
  const pattern = mode === "date" ? "dd/MM/yyyy" : "HH:mm";
  const { colors, scheme } = useTheme();
  const [open, setOpen] = useState(false);
  const grouped = variant === "grouped";

  const openPicker = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: value ?? new Date(),
        mode,
        onValueChange: (_, date) => onChange(date),
      });
    } else if (!value) {
      // Sem data ainda: o primeiro toque preenche hoje e abre o seletor.
      onChange(new Date());
      setOpen(true);
    } else {
      setOpen((current) => !current);
    }
  };

  return (
    <View style={grouped ? styles.groupedField : styles.field}>
      {grouped ? (
        <Text variant="caption" color={error ? "danger" : "textMuted"}>
          {label}
        </Text>
      ) : (
        <Text variant="label">{label}</Text>
      )}
      {grouped && Platform.OS === "ios" && value ? (
        // Na célula estreita do bloco, o iOS usa o seletor compacto, que abre o calendário por cima da tela.
        <View style={styles.compactRow}>
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            locale="pt-BR"
            themeVariant={scheme}
            accentColor={colors.primary}
            accessibilityLabel={label}
            onValueChange={(_, date) => onChange(date)}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{
            text: value ? format(value, pattern) : "Sem data",
          }}
          accessibilityHint={error}
          onPress={openPicker}
          style={
            grouped
              ? styles.groupedInput
              : [
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: error ? colors.danger : colors.border,
                  },
                ]
          }
        >
          <Text color={value ? "text" : "textMuted"}>
            {value ? format(value, pattern) : "Escolher data"}
          </Text>
        </Pressable>
      )}
      {Platform.OS === "ios" && !grouped && open && value ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display={mode === "date" ? "inline" : "spinner"}
          locale="pt-BR"
          themeVariant={scheme}
          accentColor={colors.primary}
          onValueChange={(_, date) => onChange(date)}
        />
      ) : null}
      {optional && value ? (
        <Button
          label="Limpar data"
          variant="ghost"
          onPress={() => {
            setOpen(false);
            onChange(null);
          }}
        />
      ) : null}
      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs
  },
  groupedField: {
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  groupedInput: {
    minHeight: 28,
    justifyContent: "center"
  },
  // O seletor compacto do iOS deixa um recuo à esquerda; a margem alinha a data com o rótulo.
  compactRow: {
    flexDirection: "row",
    marginLeft: -spacing.md
  },
  input: {
    minHeight: minTouchSize + 4,
    borderRadius: radius.field,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: "center",
  },
});
