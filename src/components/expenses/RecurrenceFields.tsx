import { Controller, useWatch, type Control } from 'react-hook-form';

import { FieldCell, FieldGroup } from '@/components/form/FieldGroup';
import { SwitchRow } from '@/components/form/SwitchRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { recurrences, type Recurrence } from '@/db/schema';
import { recurrenceLabels, recurrenceText } from '@/domain/recurrence';
import type { ExpenseFormInput, ExpenseFormOutput } from '@/forms/expenseForm';

const DEFAULT_RECURRENCE: Recurrence = 'mensal';

const options = recurrences.map((value) => ({ value, label: recurrenceLabels[value] }));

type RecurrenceFieldsProps = {
  control: Control<ExpenseFormInput, unknown, ExpenseFormOutput>;
};

/** "Despesa recorrente": ligado, a pessoa escolhe a frequência e o app lança as repetições. */
export function RecurrenceFields({ control }: RecurrenceFieldsProps) {
  const [recurrence, date] = useWatch({ control, name: ['recurrence', 'date'] });

  return (
    <FieldGroup>
      <FieldCell>
        <Controller
          control={control}
          name="recurrence"
          render={({ field }) => (
            <SwitchRow
              label="Despesa recorrente"
              description={
                recurrence
                  ? 'Lançada de novo sozinha, na frequência escolhida'
                  : 'Para contas que se repetem, como seguro ou estacionamento'
              }
              value={recurrence !== null}
              onChange={(on) => field.onChange(on ? DEFAULT_RECURRENCE : null)}
            />
          )}
        />
      </FieldCell>
      {recurrence ? (
        <FieldCell>
          <Text variant="caption" color="textMuted">
            Frequência
          </Text>
          <Controller
            control={control}
            name="recurrence"
            render={({ field }) => (
              <SegmentedControl options={options} value={recurrence} onChange={field.onChange} />
            )}
          />
          <Text variant="caption" color="textMuted">
            {`${recurrenceText(date, recurrence)}. As repetições aparecem ao abrir o app.`}
          </Text>
        </FieldCell>
      ) : null}
    </FieldGroup>
  );
}
