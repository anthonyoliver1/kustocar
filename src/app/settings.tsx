import { format, setHours, setMinutes } from 'date-fns';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/form/DateField';
import { FieldGroup } from '@/components/form/FieldGroup';
import { AboutContent } from '@/components/settings/AboutContent';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { ThemeCard } from '@/components/settings/ThemeCard';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { vehiclesQuery } from '@/db/repositories/vehicles';
import { vehicleName } from '@/domain/labels';
import { locationModeHints, locationModeLabels, locationModes } from '@/domain/location';
import { parseTime } from '@/domain/notificationPlan';
import { exportBackup, exportCsv, pickBackup, restoreBackup } from '@/export/dataTransfer';
import { useIsWide } from '@/hooks/useLayout';
import { syncReminderNotifications } from '@/notifications/reminderNotifications';
import { useSettingsStore, type ThemeMode } from '@/store/useSettingsStore';
import { minTouchSize, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const themeOptions: { mode: ThemeMode; label: string }[] = [
  { mode: 'auto', label: 'Automático' },
  { mode: 'light', label: 'Claro' },
  { mode: 'dark', label: 'Escuro' },
];

type SectionId = 'appearance' | 'notifications' | 'location' | 'data' | 'about';

const sections: { id: SectionId; label: string }[] = [
  { id: 'appearance', label: 'Aparência' },
  { id: 'notifications', label: 'Avisos' },
  { id: 'location', label: 'Localização' },
  { id: 'data', label: 'Seus dados' },
  { id: 'about', label: 'Sobre o app' },
];

export default function SettingsScreen() {
  const wide = useIsWide();
  // Tela larga: a seção escolhida na lista aparece ao lado.
  const [current, setCurrent] = useState<SectionId>('appearance');

  if (wide) return <WideSettings current={current} onChange={setCurrent} />;

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <AppearanceSection />
        <NotificationSection />
        <LocationSection />
        <DataSection />

        <View style={styles.section}>
          <SectionTitle>Sobre</SectionTitle>
          <Card>
            <SettingsRow icon="info" title="Sobre o app" onPress={() => router.push('/about')} />
            <WelcomeRow />
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

/** Tela larga: lista das seções à esquerda e o conteúdo da escolhida à direita. */
function WideSettings({
  current,
  onChange,
}: {
  current: SectionId;
  onChange: (id: SectionId) => void;
}) {
  const { colors } = useTheme();

  return (
    <Screen>
      <View style={styles.split}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
          style={[styles.nav, { borderRightColor: colors.border }]}
          contentContainerStyle={styles.navContent}
          accessibilityRole="tablist"
        >
          {sections.map((section) => {
            const selected = section.id === current;
            return (
              <Pressable
                key={section.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => onChange(section.id)}
                style={({ pressed }) => [
                  styles.navItem,
                  selected && { backgroundColor: colors.primarySoft },
                  pressed && styles.pressed,
                ]}
              >
                <Text variant="label" color={selected ? 'primary' : 'text'}>
                  {section.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
          style={styles.panel}
          contentContainerStyle={styles.panelContent}
        >
          {current === 'appearance' ? <AppearanceSection /> : null}
          {current === 'notifications' ? <NotificationSection /> : null}
          {current === 'location' ? <LocationSection /> : null}
          {current === 'data' ? <DataSection /> : null}
          {current === 'about' ? (
            <>
              <AboutContent />
              <Card>
                <WelcomeRow />
              </Card>
            </>
          ) : null}
        </ScrollView>
      </View>
    </Screen>
  );
}

function AppearanceSection() {
  const { scheme } = useTheme();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  return (
    <View style={styles.section}>
      <SectionTitle>Aparência</SectionTitle>
      <View accessibilityRole="radiogroup" style={styles.themes}>
        {themeOptions.map((option) => (
          <ThemeCard
            key={option.mode}
            mode={option.mode}
            label={option.label}
            selected={themeMode === option.mode}
            onPress={() => setThemeMode(option.mode)}
          />
        ))}
      </View>
      <Text variant="caption" color="textMuted">
        {themeMode === 'auto'
          ? `Segue o tema do sistema do celular (agora: ${scheme === 'dark' ? 'escuro' : 'claro'}).`
          : `Sempre ${themeMode === 'dark' ? 'escuro' : 'claro'}, independente do sistema.`}
      </Text>
    </View>
  );
}

function WelcomeRow() {
  return (
    <SettingsRow
      icon="auto_awesome"
      title="Conhecer o app"
      subtitle="Rever a apresentação das funcionalidades"
      onPress={() => router.push('/welcome')}
    />
  );
}

function NotificationSection() {
  const notificationTime = useSettingsStore((state) => state.notificationTime);
  const setNotificationTime = useSettingsStore((state) => state.setNotificationTime);
  const { hours, minutes } = parseTime(notificationTime);

  const changeTime = (date: Date | null) => {
    if (!date) return;
    const time = format(date, 'HH:mm');
    if (time === notificationTime) return;
    setNotificationTime(time);
    void syncReminderNotifications();
  };

  return (
    <View style={styles.section}>
      <SectionTitle>Avisos</SectionTitle>
      <FieldGroup>
        <DateField
          variant="grouped"
          label="Horário dos avisos"
          mode="time"
          value={setMinutes(setHours(new Date(), hours), minutes)}
          onChange={changeTime}
        />
      </FieldGroup>
      <Text variant="caption" color="textMuted">
        Os vencimentos por data avisam 7 dias e 1 dia antes, neste horário. Os por km avisam ao
        registrar o odômetro.
      </Text>
    </View>
  );
}

function LocationSection() {
  const locationMode = useSettingsStore((state) => state.locationMode);
  const setLocationMode = useSettingsStore((state) => state.setLocationMode);
  const options = locationModes.map((value) => ({ value, label: locationModeLabels[value] }));

  return (
    <View style={styles.section}>
      <SectionTitle>Localização</SectionTitle>
      <SegmentedControl options={options} value={locationMode} onChange={setLocationMode} />
      <Text variant="caption" color="textMuted">
        {locationModeHints[locationMode]}
      </Text>
      <Text variant="caption" color="textMuted">
        Usada nos abastecimentos e nas recargas. A permissão do sistema é pedida ao usar a
        localização pela primeira vez, e o local fica só no aparelho.
      </Text>
    </View>
  );
}

function DataSection() {
  const { data: vehicles } = useLiveQuery(vehiclesQuery());
  // Guarda os desmarcados: veículos novos já entram marcados.
  const [excluded, setExcluded] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const selected = vehicles
    .filter((vehicle) => !excluded.includes(vehicle.id))
    .map((vehicle) => vehicle.id);

  const run = async (task: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await task();
      return true;
    } catch (error) {
      console.warn(failure, error);
      Alert.alert(failure, 'Tente de novo.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: number) =>
    setExcluded((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const restore = async () => {
    const backup = await pickBackup();
    if (backup === null) return;
    if (backup === 'invalid') {
      Alert.alert(
        'Arquivo inválido',
        'Escolha um arquivo .json de backup exportado pelo KustoCar.',
      );
      return;
    }
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    Alert.alert(
      'Substituir todos os dados?',
      `O backup tem ${count(backup.vehicles.length, 'veículo', 'veículos')} e ${count(backup.expenses.length, 'despesa', 'despesas')}. Todos os veículos, despesas e vencimentos atuais serão apagados. Isso não pode ser desfeito.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Substituir',
          style: 'destructive',
          onPress: async () => {
            setExcluded([]);
            if (await run(() => restoreBackup(backup), 'Não foi possível restaurar o backup.')) {
              Alert.alert('Backup restaurado');
            }
          },
        },
      ],
    );
  };

  const nothingSelected = selected.length === 0;

  return (
    <View style={styles.section}>
      <SectionTitle>Seus dados</SectionTitle>
      <Card>
        <SettingsRow
          icon="table_chart"
          title="Exportar planilha (CSV)"
          subtitle="Todas as despesas e abastecimentos, uma linha por lançamento"
          disabled={busy || nothingSelected}
          onPress={() =>
            void run(() => exportCsv(selected), 'Não foi possível exportar a planilha.')
          }
        />
        <SettingsRow
          icon="storage"
          title="Backup completo (JSON)"
          subtitle="Veículos, despesas, vencimentos e fotos, para restaurar depois"
          disabled={busy || nothingSelected}
          onPress={() => void run(() => exportBackup(selected), 'Não foi possível gerar o backup.')}
        />
        <SettingsRow
          icon="settings_backup_restore"
          title="Restaurar backup"
          subtitle="Substitui todos os dados do app pelos do arquivo"
          disabled={busy}
          onPress={() => void restore()}
        />
        {vehicles.length > 0 ? (
          <View style={styles.include}>
            <Text variant="caption" color="textMuted">
              Incluir na exportação
            </Text>
            <View style={styles.chips}>
              {vehicles.map((vehicle) => (
                <Chip
                  key={vehicle.id}
                  label={vehicleName(vehicle)}
                  selected={selected.includes(vehicle.id)}
                  checkmark
                  onPress={() => toggle(vehicle.id)}
                />
              ))}
            </View>
          </View>
        ) : null}
      </Card>
      <Text variant="caption" color="textMuted">
        Seus dados ficam só no aparelho. Exporte com frequência para não perder nada se trocar de
        celular.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  section: { gap: spacing.sm },
  split: { flex: 1, flexDirection: 'row' },
  nav: { flex: 0.8, borderRightWidth: StyleSheet.hairlineWidth },
  navContent: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.xl,
    paddingRight: spacing.md,
    gap: spacing.xs,
  },
  navItem: {
    minHeight: minTouchSize + 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.field,
  },
  pressed: { opacity: 0.6 },
  panel: { flex: 1.2 },
  panelContent: {
    paddingVertical: spacing.lg,
    paddingLeft: spacing.xl,
    paddingRight: spacing.xxl,
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  themes: { flexDirection: 'row', gap: spacing.sm },
  include: { gap: spacing.sm, paddingTop: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
