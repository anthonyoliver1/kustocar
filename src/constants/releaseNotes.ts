/** Uma versão publicada do app, como aparece em Ajustes › Sobre › Versões. */
export type ReleaseNote = {
  /** Versão pública, igual ao `expo.version` do app.json ("1.0.0"). */
  version: string;
  /** Dia em que a versão foi preparada ('yyyy-MM-dd'). */
  date: string;
  /** Uma frase sobre a versão, escrita para quem usa o app. */
  summary: string;
  /** Destaques curtos, em linguagem de produto (não técnica). */
  highlights: string[];
};

/**
 * Histórico de versões exibido no app, da mais nova para a mais antiga. Toda versão pública
 * precisa de uma entrada aqui, coerente com a seção dela no CHANGELOG.md. A skill
 * changelog-version mantém este arquivo (veja "Perfil de release" no AGENTS.md).
 */
export const releaseNotes: readonly ReleaseNote[] = [
  {
    version: '1.3.0',
    date: '2026-12-17',
    summary:
      'Despesas recorrentes, localização nos abastecimentos e o histórico do preço do combustível.',
    highlights: [
      'Novo interruptor "Despesa recorrente" ao criar ou editar uma despesa',
      'Frequência mensal, trimestral ou anual',
      'As repetições aparecem sozinhas ao abrir o app; apagar uma delas não a recria',
      'Registre onde você abasteceu, com mapa para confirmar o local (Ajustes › Localização)',
      'Relatórios mostram o histórico do preço do combustível e o menor preço que você pagou',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-10',
    summary: 'Compare os gastos de cada mês com os do mês anterior nos relatórios.',
    highlights: [
      'Toque numa barra do gráfico para ver os gastos daquele mês',
      'Diferença para o mês anterior em reais e em porcentagem',
      'Gastos por categoria dos dois meses lado a lado',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-28',
    summary: 'Lembretes do seu jeito, foto do veículo em mais telas e layout para telas grandes.',
    highlights: [
      '"Lembrar da próxima" por data, por km ou pelos dois, com os prazos que você escolher',
      'Avisos por km ao registrar um odômetro perto do limite ou que chega a ele',
      'Escolha do veículo ao lançar uma despesa',
      'Despesas duplicadas podem ser revisadas antes de salvar',
      'Foto do veículo no Início, em Trocar veículo e em Veículos',
      'Duas colunas em dobráveis abertos e tablets',
      'Preços com centavos e odômetro com ponto de milhar enquanto você digita',
      'Correções na exibição das fotos e comprovantes e na inclusão deles no backup',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-27',
    summary: 'Primeira versão do KustoCar: todos os gastos do seu veículo, num só lugar.',
    highlights: [
      'Carros, motos e utilitários a combustão, híbridos e elétricos',
      'Despesas por categoria, com comprovante e itens',
      'Abastecimentos e recargas com consumo médio, custo por km e autonomia',
      'IPVA, licenciamento, seguro e revisões com aviso antes do vencimento',
      'Relatórios por período, com exportação em PDF',
      'Backup completo e planilha CSV das despesas',
    ],
  },
];
