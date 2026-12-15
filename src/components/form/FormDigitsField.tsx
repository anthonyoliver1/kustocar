import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { DigitsField, type DigitsFieldProps } from '@/components/ui/DigitsField';
import { MAX_KM_DIGITS, MAX_MONEY_DIGITS, maskKm, maskMoney } from '@/domain/input';

type FormDigitsFieldProps<T extends FieldValues, TOutput extends FieldValues> = Pick<
  DigitsFieldProps,
  'label' | 'variant' | 'format' | 'maxDigits' | 'placeholder'
> & {
  control: Control<T, unknown, TOutput>;
  name: FieldPath<T>;
};

/** DigitsField ligado ao react-hook-form, com a mensagem de erro do campo. */
function FormDigitsField<T extends FieldValues, TOutput extends FieldValues>({
  control,
  name,
  ...props
}: FormDigitsFieldProps<T, TOutput>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <DigitsField
          {...props}
          ref={field.ref}
          value={field.value as string}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

/** Preço em reais com duas casas: os centavos preenchem da direita (5-9-9 → 5,99). */
export function FormPriceField<T extends FieldValues, TOutput extends FieldValues>(
  props: Omit<FormDigitsFieldProps<T, TOutput>, 'format' | 'maxDigits' | 'placeholder'>,
) {
  return (
    <FormDigitsField
      {...props}
      format={maskMoney}
      maxDigits={MAX_MONEY_DIGITS}
      placeholder="0,00"
    />
  );
}

/** Odômetro com ponto de milhar (4-8-3-2-0 → 48.320). */
export function FormKmField<T extends FieldValues, TOutput extends FieldValues>(
  props: Omit<FormDigitsFieldProps<T, TOutput>, 'format' | 'maxDigits'>,
) {
  return <FormDigitsField {...props} format={maskKm} maxDigits={MAX_KM_DIGITS} />;
}
