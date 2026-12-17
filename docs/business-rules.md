# Regras de negócio

As regras ficam em `src/domain/`, em funções puras: recebem dados e devolvem resultados, sem React, banco ou data atual escondida (`today`/`now` chegam por parâmetro). Cada arquivo tem testes em `src/domain/__tests__/`. Para mudar uma regra, mude aqui e atualize o teste.

| Arquivo                                | Assunto                                                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `powertrain.ts`                        | O que cada motorização usa                                                                                   |
| `fueling.ts`                           | Abastecimento, recarga, consumo, autonomia, etanol × gasolina                                                |
| `fuelPrices.ts`                        | Histórico do preço pago por litro, menor e maior preço (Relatórios)                                          |
| `location.ts`                          | Modos de localização, valor inicial do botão e validação das coordenadas (veja [location.md](location.md))   |
| `recurrence.ts`                        | Despesa recorrente: datas das repetições e texto de apoio                                                    |
| `odometer.ts`                          | Validação do odômetro e km rodados                                                                           |
| `reminders.ts`                         | Lembretes automáticos, "Lembrar da próxima", edição de datas, selo do veículo                                |
| `dueItems.ts`                          | Agrupamento e textos da tela Vencimentos                                                                     |
| `notificationPlan.ts`                  | Quais avisos agendar (veja [notifications.md](notifications.md))                                             |
| `kmNotices.ts`                         | Quais avisos por km enviar (veja [notifications.md](notifications.md#avisos-por-km))                         |
| `period.ts`                            | Períodos, variação percentual, km rodados no período                                                         |
| `reports.ts`                           | Relatório por veículo e período                                                                              |
| `costs.ts`                             | Custo por km                                                                                                 |
| `categories.ts`                        | Grupos de categoria e totais                                                                                 |
| `expenseList.ts`                       | Filtro e agrupamento por mês da lista de despesas                                                            |
| `vehicles.ts`                          | Próximo veículo ativo depois de uma remoção                                                                  |
| `images.ts`                            | Quais imagens estão sem uso (veja [export-and-backup.md](export-and-backup.md#imagens-fotos-e-comprovantes)) |
| `layout.ts`                            | Tela larga e tela grande (veja [foldables.md](foldables.md))                                                 |
| `input.ts`                             | Conversão do texto digitado em números e máscaras de preço e odômetro                                        |
| `format.ts`, `labels.ts`               | Formatação pt-BR e rótulos                                                                                   |
| `backup.ts`, `csv.ts`, `reportHtml.ts` | Formatos de exportação (veja [export-and-backup.md](export-and-backup.md))                                   |

## Motorização

| `powertrain`     | Rótulo          | Abastece (`usesFuel`) | Recarrega (`usesCharging`) |
| ---------------- | --------------- | --------------------- | -------------------------- |
| `combustao`      | Combustão       | sim                   | não                        |
| `hibrido`        | Híbrido         | sim                   | não                        |
| `hibrido_plugin` | Híbrido plug-in | sim                   | sim                        |
| `eletrico`       | Elétrico        | não                   | sim                        |

O que muda conforme a motorização:

- **Categorias de despesa:** `categoriesFor(powertrain)` tira Combustível de quem não abastece e Recarga de quem não recarrega. Ao trocar o veículo de uma nova despesa, ou ao duplicar, a categoria que ele não usa vira Outros (`compatibleCategory`).
- **Combustível ao trocar de veículo ou duplicar um abastecimento** (`linesForFuels`): as linhas com combustível aceito pelo veículo ficam como estão. As outras ficam em branco, no primeiro combustível aceito, porque o preço e a quantidade eram de outro combustível.
- **Botões do Início:** Abastecer, Recarregar ou os dois. No plug-in, Nova despesa vai para uma linha própria.
- **Cadastro:**
  - quem abastece precisa de ao menos um combustível e da capacidade do tanque;
  - no elétrico a bateria é obrigatória, no plug-in é opcional;
  - o elétrico grava tanque 0 e nenhum combustível, e quem não recarrega grava bateria `null`.
- **Telas de novo abastecimento e nova recarga:** só listam os veículos que usam aquela energia.
- **Consumo:** km/l para abastecimentos e km/kWh para recargas, calculados separadamente (veja abaixo).

## Abastecimento e recarga

- **Registro:** um abastecimento é uma despesa da categoria `combustivel` e uma recarga é uma despesa da categoria `recarga`. As duas têm uma linha em `fuelings` e uma ou duas linhas de energia em `fueling_lines`.
- **Unidades:** litros; m³ no GNV; kWh na eletricidade (`quantityUnit`).
- **Modo "Valor pago":** a quantidade é o valor ÷ o preço por unidade (`litersFromAmount`).
- **Total pago:** soma das linhas (quantidade × preço, arredondado) menos o desconto ou cashback (`totalPaidCents`).
- **Variação de preço:** compara com o último abastecimento do mesmo combustível (`lastPriceOf`, `priceVariation`).
- **Localização:** opcional; guarda latitude e longitude de onde a pessoa abasteceu ou recarregou. As regras estão em [location.md](location.md).

### Consumo

O consumo é calculado **de tanque cheio a tanque cheio** (`consumptionAt`). Na recarga, de carga completa a carga completa.

```
consumo = (odômetro do cheio atual − odômetro do cheio anterior)
          ÷ (quantidade do cheio atual + quantidade dos parciais entre os dois)
```

- Num abastecimento parcial não há cálculo. Também não há sem um tanque cheio anterior, nem se houver GNV no ciclo.
- **Consumo médio do veículo:** média dos **3 últimos ciclos** fechados (`AVERAGE_CYCLES = 3`, `averageConsumption`).
- **Por energia:** `vehicleConsumption` calcula km/l pelos abastecimentos e km/kWh pelas recargas, cada um com os seus ciclos. O valor é `null` quando a motorização não usa aquela energia. No plug-in os dois saem inflados, porque parte dos km foi feita com a outra energia.
- **Autonomia:** consumo × capacidade do tanque, ou da bateria em kWh (`autonomyKm`).
- **Prévia durante o lançamento** (`fuelingPreview`): km desde o anterior, consumo (só com tanque cheio), custo por km, autonomia e comparação com a média dos ciclos anteriores.

### Etanol × gasolina

Aparece quando o veículo aceita os dois (`acceptsGasolineAndEthanol`).

- **Cálculo:** preço do etanol ÷ preço da gasolina. O etanol compensa quando o resultado é **≤ 0,70**.
- **Preços usados:** os digitados no abastecimento. Se faltar algum, entra o último pago daquele combustível (`comparisonPrices`).

## Odômetro

- **Validação ao lançar** (`checkOdometer`):
  - menor que o último registro: erro no campo;
  - mais de **2.000 km** acima do último: pede confirmação (`ODOMETER_JUMP_CONFIRM_KM`).
  - "último registro": ao lançar, o odômetro do veículo. Ao editar uma despesa, o maior odômetro das outras despesas anteriores a ela; ao editar um abastecimento, o do abastecimento anterior. Assim um km digitado errado pode ser corrigido.
- **Veículo:** o odômetro só sobe. Uma despesa com odômetro maior atualiza o veículo; uma menor não mexe nele. Por isso, trocar o veículo no formulário de despesa limpa o odômetro digitado.
- **Correção:** se a edição baixa o odômetro de uma despesa que tinha subido o veículo, o veículo volta ao maior odômetro registrado.
- **Edição do veículo:** o odômetro não pode ficar abaixo do maior registrado nas despesas.
- **Km rodados** (`kmDriven`): odômetro atual − odômetro do abastecimento anterior do mesmo veículo.

## Vencimentos

### Criação automática no cadastro (`vehicleReminders`)

Só com lembretes ligados no veículo:

| Campo do cadastro              | Lembretes criados                                                              |
| ------------------------------ | ------------------------------------------------------------------------------ |
| Vencimento do IPVA, cota única | "IPVA <ano>" na data                                                           |
| Vencimento do IPVA, parcelado  | 3 parcelas mensais, "IPVA <ano> · parcela 1/3", "2/3", "3/3", a partir da data |
| Vencimento do licenciamento    | "Licenciamento <ano>"                                                          |
| Fim da apólice                 | "Renovação do seguro"                                                          |

### Edição das datas no veículo (`vehicleReminderChanges`)

- Só age no campo cuja data mudou.
- **Com vencimento em aberto daquele tipo:** atualiza a data dele. No IPVA parcelado, move a próxima parcela e as seguintes, com um mês entre elas. As parcelas pagas não mudam.
- **Sem vencimento em aberto:** cria como no cadastro.
- **Título:** se a data muda de ano, o título acompanha ("IPVA 2026" → "IPVA 2027"). Títulos escritos à mão ficam como estão.
- **Campo esvaziado:** não apaga nada.
- **Valores iniciais dos campos:** a data do vencimento em aberto mais próximo de cada tipo (`openDueDates`).

### "Lembrar da próxima" (`nextReminderFor`)

Ao salvar uma despesa com essa opção, o app cria um lembrete com o mesmo título. A pessoa escolhe ser lembrada por **data**, por **km** ou pelos **dois** (vale o que vier primeiro). As sugestões (`defaultRemindMode`, `defaultNextDate`, `NEXT_KM`) são:

| Opção        | Sugestão                                 | Regra                                                                                     |
| ------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| Lembrar por  | os dois em `manutencao`; data nas demais | acompanha a categoria até a pessoa escolher                                               |
| Na data      | 12 meses depois da despesa               | acompanha a data da despesa até a pessoa escolher; precisa ser depois dela                |
| Daqui a (km) | 10.000 km                                | maior que zero. Conta a partir do odômetro da despesa ou, sem ele, do odômetro do veículo |

- **No formulário:** `remindBy` e `remindDate` ficam em `null` enquanto valem as sugestões. `nextReminderChoice` junta as escolhas e as sugestões. O schema devolve `nextReminder`, ou `null` com a opção desligada. Só são validados os campos do modo escolhido.
- **Avisos:** pela data, 7 dias e 1 dia antes. Por km, ao registrar um odômetro perto do limite e ao atingi-lo (veja [notifications.md](notifications.md#avisos-por-km)). Os dois exigem os lembretes do veículo ligados. O formulário explica isso.
- **Não se repete:** marcar como pago não cria o próximo.

O tipo do lembrete depende da categoria:

| Categoria da despesa | Tipo do lembrete |
| -------------------- | ---------------- |
| manutencao           | `revisao`        |
| seguro               | `seguro`         |
| ipva                 | `ipva`           |
| licenciamento        | `licenciamento`  |
| outras               | `outro`          |

O lembrete fica ligado à despesa (`expense_id`). Na edição de uma despesa que já tem lembrete, a opção não aparece.

### Situação e agrupamento (`dueItems.ts`)

- **Em aberto:** status `pendente` ou `adiado`. Os pagos saem da lista e vão para "Pagos recentemente".
- **Grupos** (`dueGroupOf`):
  - **Atrasados:** a data passou ou o km foi atingido.
  - **Próximos 60 dias** (`SOON_DAYS = 60`).
  - **Mais adiante:** inclui os que só têm km.
- **Ordem:** atrasados, próximos e mais adiante. Dentro de cada grupo, os com data do mais próximo ao mais distante, e depois os só por km.
- **IPVA parcelado:** as parcelas aparecem num card só (mesmo veículo e mesmo título antes de " · parcela"). O card fica no grupo da primeira parcela em aberto. "Marcar como pago" e "Adiar" agem sobre essa parcela.
- **Ações:**
  - "Marcar como pago" muda o status para `pago` e grava o dia em `paid_at`. Um aviso no pé da tela oferece "Desfazer" por 6 segundos, que volta ao status anterior (`pendente` ou `adiado`);
  - "Adiar" grava uma nova data, e o km, se houver, continua valendo.

  Depois de qualquer uma das ações (e do "Desfazer" e do "Reabrir"), a tela reagenda os avisos.
- **Pagos recentemente** (`recentlyPaid`, `RECENT_PAID_DAYS = 90`): seção fechada no fim da tela, com os pagos dos últimos 90 dias, do mais recente ao mais antigo. Segue o filtro de veículo. Os pagos antes de existir `paid_at` usam a data de vencimento; os só por km ficam de fora. "Reabrir" volta o lembrete para `pendente`, com a mesma data e o mesmo km.
- **Textos:** `dueWhenText` gera "vence 15/01", "venceu 02/11", "passou 1.905 km". `dueStatusText` gera "Atrasado", "Hoje", "1 dia", "55 dias", "faltam 800 km".

### Selo do veículo (`vehicleStatus`)

| Situação                          | Selo                                            |
| --------------------------------- | ----------------------------------------------- |
| Algum vencimento atrasado         | "<título>: atrasado"                            |
| Próximo vencimento em até 60 dias | "<título>: em N dias" ou "<título>: vence hoje" |
| Nenhum dos dois                   | "Em dia"                                        |

## Períodos e relatórios

- **Mês até hoje** (`monthToDate`): do dia 1 até hoje. O Início compara com o mesmo período do mês anterior (`samePeriodPreviousMonth`), do dia 1 até o mesmo dia, ou até o último dia se o mês anterior for mais curto.
- **Variação** (`percentChange`): sem valor anterior, não calcula.
- **Km rodados no período** (`kmInPeriod`): maior odômetro dentro do período − maior odômetro antes dele. Sem leitura antes ou dentro do período, não calcula.
- **Custo por km** (`costPerKmCents`): total pago ÷ km rodados. Sem km, não calcula.

### Relatório (`buildReport`)

- **Período:** 3, 6 ou 12 meses, terminando no mês atual (que vai até hoje).
- **Valores calculados:**
  - total no período;
  - média mensal: total ÷ N, contando o mês atual;
  - total de cada mês, para as barras;
  - grupos de categoria com a participação de cada um, do maior para o menor;
  - km rodados e custo por km.
- **Exportação:** a tela exporta exatamente esse relatório em PDF (veja [export-and-backup.md](export-and-backup.md#pdf-do-relatório)).

### Histórico do preço do combustível (`fuelPriceSummaries`)

Aparece em Relatórios, para veículos que usam combustível (`usesFuel`). Vale para **todo o histórico** do veículo, sem seguir o período de 3, 6 ou 12 meses.

- **Quem entra:** linhas de combustível com preço maior que zero. A eletricidade (kWh) fica de fora: o histórico é do preço por litro (ou m³ no GNV).
- **Por combustível:** cada tipo (gasolina comum, etanol, diesel…) tem o seu resumo, do mais usado ao menos usado.
- **Valores calculados:** menor preço (`lowest`), maior (`highest`), último (`latest`), média simples (`averageMilli`) e variação da última compra contra a anterior (`changeMilli`; sem valor com uma compra só). Em empate de preço, o menor é o da compra mais recente.
- **Tela:** `FuelPriceHistory` mostra chips para escolher o combustível, o card do menor preço com data e posto, Último, Média e Maior, e a lista das 5 compras mais recentes, com "Ver as N compras".
- **Dados:** `fuelPriceHistoryQuery(vehicleId)` (veja [database.md](database.md#fuelingsts)). Os preços ficam em milésimos de real.

## Despesa recorrente

Em Nova despesa, a opção **Despesa recorrente** (`RecurrenceFields`) repete a despesa todo mês, a cada 3 meses ou todo ano (`mensal`, `trimestral`, `anual`). Serve para parcelas de financiamento, mensalidades e seguros.

- **Original e cópias:** a despesa criada com a repetição ligada é a **original** e guarda `recurrence`. Cada repetição vencida vira uma despesa comum, a **cópia**, com `recurring_from_id` apontando para a original. A cópia repete veículo, categoria, descrição, valor, local, pagamento, observações e itens. Não repete odômetro nem comprovante, que são do dia da original.
- **Quando gera:** `generateRecurringExpenses` roda ao abrir o app, depois das migrações. Não há agendamento em segundo plano: se o app ficou meses fechado, as repetições atrasadas entram todas na próxima abertura. Só entram as que já venceram, até o momento atual.
- **Datas** (`occurrenceDate`): contadas sempre da data da original (original + n × intervalo), para o dia não "escorregar" (31/01 → 28/02 → 31/03, e não 28/02 → 28/03).
- **Marcador** (`recurrence_generated_until`): a original guarda a data da última repetição lançada, e `dueOccurrences` gera as datas depois dele. Por isso:
  - apagar uma cópia **não** faz o app recriá-la;
  - editar a data da original não duplica nem pula repetições;
  - ligar a recorrência numa despesa antiga só vale daqui para frente (o marcador começa em "agora"), sem lançar o passado.
- **Criar com data no passado:** é diferente de ligar na edição. Uma despesa nova já recorrente começa sem marcador, então todas as repetições desde a data dela entram na próxima abertura do app (por exemplo, um seguro mensal cadastrado com data de março lança abril, maio… até hoje).
- **Limite:** no máximo 1.200 repetições por execução (`MAX_OCCURRENCES`), como trava contra uma data muito antiga.
- **Para parar:** edite a original e desligue a opção. As cópias já lançadas continuam como despesas normais.
- **Excluir a original:** as cópias ficam, como despesas comuns; o vínculo vira `null` (`ON DELETE SET NULL`).
- **Trocar o veículo da original:** as cópias já lançadas ficam no veículo antigo e as próximas entram no novo. No backup de um veículo só, o vínculo de uma cópia sem a original é desfeito (veja [export-and-backup.md](export-and-backup.md#validação-e-segurança)).
- **Backup e duplicar:** os três campos vão no backup (`.default(null)` nos backups antigos). Duplicar uma despesa não copia a recorrência.

## Categorias

São 11 categorias em 6 grupos (`categoryGroup`, `totalsByGroup`), usados nos gráficos e nas cores:

| Grupo              | Categorias                             |
| ------------------ | -------------------------------------- |
| Combustível        | combustivel                            |
| Recarga            | recarga                                |
| Manutenção         | manutencao                             |
| Seguro             | seguro                                 |
| Impostos e pedágio | ipva, licenciamento, pedagio           |
| Outros             | multa, estacionamento, lavagem, outros |

## Itens da despesa

Os itens são opcionais e servem para detalhar peças e serviços (`src/forms/expenseForm.ts`).

- **Sem itens:** o valor da despesa é o digitado e precisa ser maior que zero.
- **Com ao menos um item:** cada item precisa de descrição e valor maior que zero. O valor da despesa passa a ser a **soma dos itens**: o campo fica só para leitura, com "Soma dos itens", e o valor digitado antes é ignorado.
- **Edição:** os itens salvos voltam para o formulário e podem ser alterados, removidos ou acrescentados. Ao salvar, os itens são trocados pelos novos.
- **Abastecimentos e recargas:** não têm itens. O detalhamento deles são as linhas de combustível ou energia.

## Lista de despesas

- **Filtro** (`filterExpenses`): por veículo, categoria e texto. A busca ignora maiúsculas e acentos ("oleo" acha "Óleo").
- **Agrupamento** (`groupByMonth`): por mês ("Novembro 2026"), com o total do mês, mantendo a ordem recebida.

## Veículo ativo depois de remover

`nextActiveAfterRemoval` escolhe o próximo da lista. Se o removido era o último, escolhe o anterior. Sem outros veículos, nenhum.
