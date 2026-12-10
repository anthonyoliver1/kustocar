import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { TextField } from '@/components/ui/TextField';

type FormTextFieldProps<T extends FieldValues, TOutput extends FieldValues> = Omit<
  TextInputProps,
  'value' | 'onChangeText'
> & {
  control: Control<T, unknown, TOutput>;
  name: FieldPath<T>;
  label: string;
  helper?: string;
  variant?: 'boxed' | 'grouped' | 'underline';
  /** Ajusta o texto enquanto a pessoa digita (ex.: placa em maiúsculas). */
  format?: (text: string) => string;
};

/** TextField ligado ao react-hook-form, com a mensagem de erro do campo. */
export function FormTextField<T extends FieldValues, TOutput extends FieldValues>({
  control,
  name,
  format,
  ...props
}: FormTextFieldProps<T, TOutput>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={field.value as string}
          onChangeText={(text) => field.onChange(format ? format(text) : text)}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
