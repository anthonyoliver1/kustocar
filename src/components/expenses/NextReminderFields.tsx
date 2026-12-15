import { format, parseISO } from 'date-fns';
import { Controller, useWatch, type Control } from 'react-hook-form';

import { DateField } from '@/components/form/DateField';
import { FieldCell, FieldGroup, FieldRow } from '@/components/form/FieldGroup';
import { FormKmField } from '@/components/form/FormDigitsField';
import { SwitchRow } from '@/components/form/SwitchRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import type { Vehicle } from '@/db/schema';
import { formatInputKm, formatKm } from '@/domain/format';
import { digitsToNumber } from '@/domain/input';
import { NOTIFY_KM_BEFORE } from '@/domain/kmNotices';
import {
  defaultNextDate,
  defaultRemindMode,
  nextReminderChoice,
  nextReminderDue,
  NEXT_KM,
  reminderDueText,
} from '@/domain/reminders';
import type { ExpenseFormInput, ExpenseFormOutput } from '@/forms/expenseForm';

const modeOptions = [
  { value: 'date', label: 'Data' },
  { value: 'km', label: 'Km' },
  { value: 'both', label: 'Os dois' },
] as const;

type NextReminderFieldsProps = {
  control: Control<ExpenseFormInput, unknown, ExpenseFormOutput>;
  vehicle: Pick<Vehicle, 'odometerKm' | 'remindersEnabled'>;
};

/** "Lembrar da próxima": ligado, a pessoa escolhe a data, os km ou os dois, e vê quando vence. */
export function NextReminderFields({ control, vehicle }: NextReminderFieldsProps) {
  const [remindNext, remindBy, remindDate, remindKm, category, date, odometerKm] = useWatch({
    control,
    name: ['remindNext', 'remindBy', 'remindDate', 'remindKm', 'category', 'date', 'odometerKm'],
  });
  const mode = remindBy ?? defaultRemindMode(category);
  const baseKm = digitsToNumber(odometerKm) ?? vehicle.odometerKm;
  const choice = nextReminderChoice({
    category,
    date,
    remindBy,
    remindDate,
    remindKm: digitsToNumber(remindKm),
  });

  return (
    <FieldGroup>
      <FieldCell>
        <Controller
          control={control}
          name="remindNext"
          render={({ field }) => (
            <SwitchRow
              label="Lembrar da próxima"
              description={
                remindNext
                  ? 'Escolha como quer ser lembrado'
                  : 'Cria um vencimento para a próxima vez'
              }
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FieldCell>
      {remindNext ? (
        <FieldCell>
          <Text variant="caption" color="textMuted">
            Lembrar por
          </Text>
          <Controller
            control={control}
            name="remindBy"
            render={({ field }) => (
              <SegmentedControl options={modeOptions} value={mode} onChange={field.onChange} />
            )}
          />
        </FieldCell>
      ) : null}
      {remindNext ? (
        <FieldRow>
          {mode !== 'km' ? (
            <Controller
              control={control}
              name="remindDate"
              render={({ field, fieldState }) => (
                <DateField
                  variant="grouped"
                  label="Na data"
                  value={parseISO(field.value ?? defaultNextDate(date))}
                  onChange={(next) => next && field.onChange(format(next, 'yyyy-MM-dd'))}
                  error={fieldState.error?.message}
                />
              )}
            />
          ) : null}
          {mode !== 'date' ? (
            <FormKmField
              variant="grouped"
              control={control}
              name="remindKm"
              label="Daqui a (km)"
              placeholder={formatInputKm(NEXT_KM)}
            />
          ) : null}
        </FieldRow>
      ) : null}
      {remindNext ? (
        <FieldCell>
          <Text variant="label">{reminderDueText(nextReminderDue(choice, baseKm))}</Text>
          {mode !== 'date' ? (
            <Text variant="caption" color="textMuted">
              {`Os km contam a partir de ${formatKm(baseKm)}.`}
            </Text>
          ) : null}
          {!vehicle.remindersEnabled ? (
            <Text variant="caption" color="textMuted">
              Os lembretes deste veículo estão desligados: aparece em Vencimentos, mas sem aviso.
            </Text>
          ) : null}
          {vehicle.remindersEnabled && mode !== 'km' ? (
            <Text variant="caption" color="textMuted">
              Pela data, você recebe avisos 7 dias e 1 dia antes.
            </Text>
          ) : null}
          {vehicle.remindersEnabled && mode !== 'date' ? (
            <Text variant="caption" color="textMuted">
              {(choice.kmAhead ?? 0) > NOTIFY_KM_BEFORE
                ? `Por km, o aviso chega ao registrar um odômetro perto do limite (faltando até ${formatKm(NOTIFY_KM_BEFORE)}) e ao atingir o limite.`
                : 'Por km, o aviso chega ao registrar um odômetro que atinge o limite.'}
            </Text>
          ) : null}
        </FieldCell>
      ) : null}
    </FieldGroup>
  );
}
