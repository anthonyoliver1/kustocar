import type { IconName } from '@/components/ui/Icon';
import type { ColorToken } from '@/theme/tokens';

export type WelcomePage = {
  key: string;
  /** Sem ícone, a página mostra o ícone do app (a primeira). */
  icon: IconName | null;
  color: ColorToken;
  title: string;
  text: string;
};

/** Boas-vindas: apresentação e as quatro funcionalidades principais, uma por página. */
export const welcomePages: readonly WelcomePage[] = [
  {
    key: 'intro',
    icon: null,
    color: 'primary',
    title: 'Bem-vindo ao KustoCar',
    text: 'Todos os gastos do seu veículo num só lugar. Veja o que dá para fazer.',
  },
  {
    key: 'fueling',
    icon: 'local_gas_station',
    color: 'catFuel',
    title: 'Abastecimentos e recargas',
    text: 'Registre litros ou kWh e o preço. O app calcula o consumo, a autonomia e mostra se o etanol compensa.',
  },
  {
    key: 'expenses',
    icon: 'receipt_long',
    color: 'catMaintenance',
    title: 'Todas as despesas',
    text: 'Manutenção, seguro, IPVA, multas, estacionamento e mais. Busque e filtre por veículo e categoria.',
  },
  {
    key: 'reminders',
    icon: 'notifications_active',
    color: 'catTaxes',
    title: 'Vencimentos com aviso',
    text: 'IPVA, licenciamento, seguro e revisões. Você recebe um aviso 7 dias e 1 dia antes, no horário que escolher.',
  },
  {
    key: 'reports',
    icon: 'bar_chart',
    color: 'catInsurance',
    title: 'Relatórios e seus dados',
    text: 'Gastos por mês e por categoria, e custo por km. Exporte em PDF, planilha ou faça um backup completo.',
  },
];
