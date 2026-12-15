import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconTile } from '@/components/ui/IconTile';
import { reminderColors, reminderIcons } from '@/components/ui/icons';
import { ListRow } from '@/components/ui/ListRow';
import type { Reminder } from '@/db/schema';
import { dueGroupOf } from '@/domain/dueItems';
import { formatCents, formatDueDate, formatKm } from '@/domain/format';
import { daysUntil, SOON_DAYS } from '@/domain/reminders';

type UpcomingRemindersCardProps = {
  reminders: Reminder[];
  odometerKm: number;
  today: Date;
};

export function UpcomingRemindersCard({
  reminders,
  odometerKm,
  today,
}: UpcomingRemindersCardProps) {
  return (
    <Card divided={reminders.length > 0}>
      {reminders.length === 0 ? (
        <EmptyState
          size="compact"
          icon="event_available"
          title="Nenhum vencimento pendente"
          description="IPVA, licenciamento, seguro e revisões aparecem aqui antes de vencer."
        />
      ) : (
        reminders.map((reminder) => (
          <ListRow
            key={reminder.id}
            title={reminder.title}
            subtitle={subtitleOf(reminder, odometerKm, today)}
            leading={<ReminderTile reminder={reminder} odometerKm={odometerKm} today={today} />}
            trailing={<DueBadge reminder={reminder} odometerKm={odometerKm} today={today} />}
          />
        ))
      )}
    </Card>
  );
}

/** Ícone do tipo de vencimento; em destaque (laranja) quando está atrasado ou vence em até 60 dias. */
function ReminderTile({
  reminder,
  odometerKm,
  today,
}: {
  reminder: Reminder;
  odometerKm: number;
  today: Date;
}) {
  const urgent = dueGroupOf(reminder, odometerKm, today) !== 'later';
  return (
    <IconTile
      icon={reminderIcons[reminder.kind]}
      color={urgent ? 'warning' : reminderColors[reminder.kind]}
      background={urgent ? 'warningSoft' : 'surface2'}
    />
  );
}

function subtitleOf(reminder: Reminder, odometerKm: number, today: Date): string {
  if (reminder.dueDate) {
    const amount = reminder.amountCents ? ` · ${formatCents(reminder.amountCents)}` : '';
    return `Vence ${formatDueDate(reminder.dueDate, today)}${amount}`;
  }
  const remaining = (reminder.dueOdometerKm ?? 0) - odometerKm;
  return remaining > 0
    ? `Faltam ${formatKm(remaining)}`
    : `Aos ${formatKm(reminder.dueOdometerKm ?? 0)}`;
}

function DueBadge({
  reminder,
  odometerKm,
  today,
}: {
  reminder: Reminder;
  odometerKm: number;
  today: Date;
}) {
  if (!reminder.dueDate) {
    return (reminder.dueOdometerKm ?? 0) <= odometerKm ? (
      <Badge tone="warning" label="Atrasado" />
    ) : null;
  }
  const days = daysUntil(reminder.dueDate, today);
  if (days < 0) return <Badge tone="warning" label="Atrasado" />;
  if (days === 0) return <Badge tone="warning" label="Hoje" />;
  const label = days === 1 ? '1 dia' : `${days} dias`;
  return <Badge tone={days <= SOON_DAYS ? 'warning' : 'neutral'} label={label} />;
}
