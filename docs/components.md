# Componentes

Os componentes ficam em `src/components/`, organizados em três níveis:

- **`ui/`:** blocos genéricos do design system, sem regra de negócio.
- **`form/`:** campos e estruturas de formulário.
- **Uma pasta por funcionalidade:** `vehicles/`, `fueling/`, `expenses/`, `home/`, `reminders/`, `reports/`, `settings/`, `navigation/`, `welcome/`.

Todos leem as cores com `useTheme()` e recebem cores como `ColorToken` (veja [design-system.md](design-system.md)). A exceção é o `Icon`, que recebe a cor pronta e não usa `useTheme()`.

## `ui/`: base

| Componente          | Props principais                                                                                                                   | Para quê                                                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Text`              | `variant` (`title`, `heading`, `body`, `label`, `caption`, `money`), `color` (token), demais props do `Text`                       | Todo texto do app                                                                                                                                                                                                               |
| `MoneyText`         | `cents`, `variant` (padrão `money`)                                                                                                | Valor em reais formatado com `formatCents`                                                                                                                                                                                      |
| `Button`            | `label`, `onPress`, `variant` (`primary`, `secondary`, `ghost`, `destructive`, `dashed`, `outlineDestructive`), `icon`, `disabled` | Botões de texto (altura mínima 52)                                                                                                                                                                                              |
| `IconButton`        | `icon`, `accessibilityLabel` (obrigatório), `onPress`, `color`, `variant` (`plain`, `outlined`)                                    | Botão só com ícone (Ajustes, fechar, ações do cabeçalho)                                                                                                                                                                        |
| `Card`              | `variant` (`primary`, `secondary`, `accent`), `divided`, `selected`                                                                | Cartão. `divided` separa os filhos com linhas finas; `selected` põe a borda primária                                                                                                                                            |
| `ListRow`           | `title`, `subtitle`, `leading`, `trailing`, `onPress`, `selected`, `chevron`                                                       | Linha de lista; com `onPress` vira botão e mostra a seta (`chevron={false}` esconde). `selected` marca a linha escolhida numa lista + detalhe                                                                                   |
| `Icon`              | `name` (`IconName`), `size`, `color` (cor do tema, como `colors.primary`)                                                          | SF Symbol no iOS e Material Symbol no Android (veja [design-system.md](design-system.md#ícones))                                                                                                                                |
| `IconTile`          | `icon`, `color`, `background` (padrão `surface2`), `size` (padrão 40)                                                              | Ícone num quadrado arredondado; fica escondido do leitor de tela                                                                                                                                                                |
| `Badge`             | `label`, `tone` (`neutral`, `primary`, `warning`, `success`)                                                                       | Selo em pílula ("Ativo", "Atrasado", "Em dia")                                                                                                                                                                                  |
| `Chip`              | `label`, `selected`, `onPress`, `checkmark`                                                                                        | Filtros e escolhas (categorias, veículo do relatório)                                                                                                                                                                           |
| `SegmentedControl`  | `options`, `value`, `onChange` (genérico em `T extends string`)                                                                    | Escolha entre poucas opções (período, motorização)                                                                                                                                                                              |
| `ProgressBar`       | `value` (0 a 1), `color`, `accessibilityLabel`                                                                                     | Barra de participação (categorias no relatório)                                                                                                                                                                                 |
| `StackedBar`        | `segments` (`{ value, color }[]`), `accessibilityLabel`                                                                            | Barra dividida por grupo (gastos do mês no Início)                                                                                                                                                                              |
| `SectionTitle`      | `children` (texto), `color`                                                                                                        | Título de seção em caixa alta ("AVISOS", "SEUS DADOS")                                                                                                                                                                          |
| `TextField`         | `label`, `helper`, `error`, `variant` (`boxed`, `grouped`, `underline`) + props do `TextInput`                                     | Campo de texto; `grouped` vai dentro de `FieldGroup`                                                                                                                                                                            |
| `DigitsField`       | `label`, `value`, `onChangeText`, `format`, `maxDigits`, `placeholder`, `error`, `variant` (`grouped`, `underline`)                | Campo só de números que mostra o valor formatado. Usa o `HiddenDigitsInput`                                                                                                                                                     |
| `HiddenDigitsInput` | `ref`, `value`, `onChangeDigits`, `maxDigits`, `onFocus`, `onBlur`                                                                 | Campo escondido que recebe só os dígitos; quem o usa exibe o valor formatado. Não aceita colar. **Não formate o próprio `TextInput` a cada tecla:** nos testes no iOS com essa técnica, dígitos se perderam e trocaram de lugar |
| `EmptyState`        | `icon`, `title`, `description`, `action` (`{ label, onPress, icon?, variant? }`), `size` (`regular`, `compact`)                    | Estado vazio de telas e cards                                                                                                                                                                                                   |
| `Screen`            | `edges` (padrão `['left', 'right']`)                                                                                               | Contêiner de tela com área segura e fundo `bg`                                                                                                                                                                                  |
| `Columns`           | `wide`, `left`, `right`, `gap`, `columnGap`                                                                                        | Duas colunas na tela larga; no celular devolve os blocos em sequência (veja [foldables.md](foldables.md))                                                                                                                       |
| `Snackbar`          | `message`, `actionLabel`, `onAction`, `onDismiss`, `duration` (padrão 6000 ms)                                                     | Aviso curto no pé da tela, acima das abas, com uma ação ("Desfazer"). Some sozinho e é lido pelo leitor de tela; uma `key` nova recomeça o tempo                                                                                |

`ui/icons.ts` reúne os mapas de ícone por categoria, tipo de vencimento e tipo de veículo, além das cores dos vencimentos.

### Exemplos

```tsx
<Card divided>
  <ListRow title="Óleo e filtro" subtitle="12/11 · Manutenção" leading={<CategoryTile category="manutencao" />} />
  <ListRow title="Abastecimento" subtitle="21/11 · Combustível" leading={<CategoryTile category="combustivel" />} />
</Card>

<EmptyState
  icon="receipt_long"
  title="Nenhuma despesa lançada"
  description="As despesas do veículo aparecem aqui."
  action={{ label: 'Nova despesa', icon: 'add', onPress: () => router.push('/expense/new') }}
/>
```

## `form/`: formulários

Os formulários usam `react-hook-form` com `zodResolver` (veja [state.md](state.md#formulários)).

| Componente                               | Props principais                                                                      | Para quê                                                                                                                                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FormTextField`                          | `control`, `name`, `label`, `helper`, `variant`, `format`                             | `TextField` ligado ao react-hook-form, com o erro do campo. `format` ajusta o texto enquanto a pessoa digita (por exemplo, placa em maiúsculas)                                                                                                                  |
| `MoneyField`                             | `label`, `cents`, `onChange`, `error`, `readOnly`, `helper`                           | Valor em destaque. Digitam-se só números, e os centavos preenchem da direita (3-8-9-0-0 → R$ 389,00). `readOnly` só mostra o valor (por exemplo, a soma dos itens)                                                                                               |
| `FormPriceField` (`FormDigitsField.tsx`) | `control`, `name`, `label`, `variant`                                                 | Preço em reais com duas casas: preço por litro, m³ ou kWh, valor pago, desconto e valor dos itens. Os centavos preenchem da direita (5-9-9 → 5,99). Usa o `DigitsField`                                                                                          |
| `FormKmField` (`FormDigitsField.tsx`)    | `control`, `name`, `label`, `variant`, `placeholder`                                  | Odômetro com ponto de milhar (4-8-3-2-0 → 48.320), na despesa e no cadastro de veículo. Aceita 0 e até 7 dígitos. Usa o `DigitsField`                                                                                                                            |
| `DateField`                              | `label`, `value`, `onChange`, `mode` (`date`, `time`), `optional`, `error`, `variant` | Data ou hora. No Android abre o seletor do sistema; no iOS mostra o calendário (ou a roda de horas) abaixo do campo. `optional` mostra "Limpar"                                                                                                                  |
| `ImageField`                             | `label`, `uri`, `onChange`, `variant` (`button`, `tile`)                              | Anexa foto da câmera ou da galeria e copia para a pasta `images` do app (`saveImage`). Mostra a imagem com `currentImageUri`, porque o caminho gravado pode estar desatualizado (veja [export-and-backup.md](export-and-backup.md#imagens-fotos-e-comprovantes)) |
| `SwitchRow`                              | `label`, `description`, `value`, `onChange`                                           | Linha com interruptor, usada em "Lembrar da próxima", tanque cheio ou carga completa, plug-in e lembretes do veículo (cores em [design-system.md](design-system.md#interruptores))                                                                               |
| `FieldGroup`, `FieldRow`, `FieldCell`    | `children`                                                                            | Bloco de campos num cartão, com linhas finas entre eles. Use campos `variant="grouped"`; outros conteúdos vão em `FieldCell`                                                                                                                                     |
| `FormFooter`                             | `children`                                                                            | Rodapé fixo com as ações. A última é a principal e ocupa o espaço que sobra                                                                                                                                                                                      |
| `confirmOdometerJump(km)`                | —                                                                                     | Alerta que pede confirmação quando o odômetro salta mais de 2.000 km. Devolve `Promise<boolean>`                                                                                                                                                                 |

## Componentes por funcionalidade

### Navegação (`navigation/`)

- **`AppTabs`:** as abas nativas (veja [navigation.md](navigation.md)).
- **`tabs.ts`:** a lista de abas, com rótulos e ícones.
- **`useTabStackOptions()`:** opções da `Stack` de cada aba. Título grande no iOS e, antes do iOS 26, cabeçalho com desfoque e fundo translúcido (veja [navigation.md](navigation.md#cabeçalho-das-abas-antes-do-ios-26)).
- **`ScreenAction`:** ação principal da tela. Recebe `icon` (Material Symbol) e `iosIcon` (SF Symbol). No iOS é um botão nativo no cabeçalho; no Android, um FAB (prop `collapsed` para mostrar só o ícone). Veja [navigation.md](navigation.md#ação-principal-da-tela-screenaction).

### Veículos (`vehicles/`)

- **`VehicleTile`:** foto do veículo no formato do `IconTile`. Sem foto, ou se ela não abrir, mostra o ícone do tipo. Usado no topo do Início, em Trocar veículo, no `VehicleCard` e na lista e no detalhe da tela larga (no detalhe, só quando há foto, e maior). É decorativo para o leitor de tela, porque o nome está ao lado. Os chips de veículo continuam só com texto.
- **`VehicleCard`:** card da aba Veículos. Mostra nome, ano e placa, motorização (exceto combustão), selo "Ativo", três números (odômetro, gasto do mês, consumo) e o selo de vencimentos (`VehicleStatus`).
  - Tocar no card torna o veículo ativo.
  - O toque longo abre o menu.
- **`VehicleMenu`:** botão "⋯" com Editar e Remover.
  - iOS: `Menu` do SwiftUI (`@expo/ui/swift-ui`).
  - Android: `DropdownMenu` do Jetpack Compose (`@expo/ui/jetpack-compose`).
  - No Android, `expanded`/`onExpandedChange` permitem abrir o menu pelo toque longo.
- **`VehicleContextMenu`:** envolve o card no iOS para o toque longo abrir o menu de contexto nativo.
- **`VehicleForm`:** cadastro e edição do veículo. Campos:
  - tipo, marca, modelo, anos, placa, apelido e foto;
  - motorização: Combustão, Híbrido ou Elétrico, com o interruptor de plug-in no híbrido;
  - combustíveis aceitos, tanque, bateria e odômetro;
  - documentos e vencimentos: forma de pagamento do IPVA, datas de IPVA e licenciamento, seguradora e fim da apólice;
  - interruptor de lembretes.

  Na edição, `minOdometerKm` impede que o odômetro fique abaixo do maior registrado nas despesas.
- **`VehicleDetailPanel` e `VehicleListRow`:** lista + detalhe de Veículos na tela larga. A linha mostra nome, selo Ativo, ano e placa; o painel, as ações, os números do veículo e os vencimentos em aberto.
- **`ConsumptionText`:** consumo médio. Mostra km/l, km/kWh ou os dois (plug-in), um por linha, com a unidade menor e em cinza.

### Abastecimento e recarga (`fueling/`)

- **`FuelingScreens`:**
  - `NewFuelingScreen` lista só os veículos que usam a energia (`usesFuel`/`usesCharging`);
  - `EditFuelingScreen` carrega a despesa, o abastecimento e as linhas para editar.
- **`FuelingForm`:** formulário compartilhado. A prop `energy` (`fuel` ou `charge`) escolhe os textos, a categoria (combustivel/recarga) e os tipos de energia. Tem:
  - modo de quantidade (litros ou kWh) ou "Valor pago";
  - uma ou duas linhas (mistura de combustíveis);
  - tanque cheio ou carga completa;
  - desconto, odômetro, data, local, pagamento e observações.
- **`FuelLineCard`:** uma linha: tipo, quantidade ou valor, e preço. Mostra a variação do preço em relação ao último abastecimento do mesmo combustível.
- **`LocationField`:** "Usar localização", no fim do formulário. O botão começa conforme o ajuste de Localização e nunca fica travado; pede a permissão ao ligar, lê a posição e mostra o mapa. Estados: lendo, pronto, negado, bloqueado e erro (com "Tentar de novo"). Detalhes em [location.md](location.md).
- **`LocationMap`:** mapa de 220 de altura com um pino: `AppleMaps.View` no iOS e `GoogleMaps.View` no Android (`expo-maps`). Tocar no mapa move o pino.
- **`OdometerField`:** odômetro em destaque, com ponto de milhar e os km rodados desde o abastecimento anterior. Usa o `HiddenDigitsInput`.
- **`FuelingResultCard`:** prévia do resultado (consumo, custo por km, autonomia e comparação com a média). Só aparece com tanque cheio ou carga completa.
- **`EthanolGasolineCard`:** comparação etanol × gasolina, com a barra de 50% a 90% e o limite de 70%. Aparece se o veículo aceita os dois.
- **`energyCopy.ts`:** textos que mudam entre abastecimento e recarga.

### Despesas (`expenses/`)

- **`ExpenseForm`:** criação e edição de despesa. Campos:
  - veículo: na criação, com mais de um cadastrado, chips para escolher (começa no ativo). Com um só, ou na edição, mostra apenas o nome. Trocar limpa o odômetro e ajusta a categoria (veja [business-rules.md](business-rules.md));
  - valor (`MoneyField`), categoria (filtrada por `categoriesFor(powertrain)`) e descrição;
  - data e hora, odômetro, local e comprovante;
  - itens opcionais (descrição e valor, com `useFieldArray`). Com itens, o valor vira a soma deles e fica só para leitura;
  - "Lembrar da próxima" (`NextReminderFields`). Não aparece na edição de uma despesa que já tem lembrete ligado.

  Ao criar com Combustível ou Recarga, um atalho abre o formulário de abastecimento ou de recarga, no veículo escolhido.
- **`RecurrenceFields`:** "Despesa recorrente": botão e frequência (Mensal, Trimestral, Anual) com o texto "Repete todo mês, a partir de …". Fica antes do "Lembrar da próxima" no `ExpenseForm` (regras em [business-rules.md](business-rules.md#despesa-recorrente)).
- **`NextReminderFields`:** cartão de "Lembrar da próxima". Com a opção ligada, mostra Data, Km ou Os dois, os campos do modo escolhido, quando vence e se haverá aviso (regras em [business-rules.md](business-rules.md#lembrar-da-próxima-nextreminderfor)).
- **`ExpenseDetail`:** `ExpenseDetailContent` (valor, dados, abastecimento, itens, observações, comprovante e lembrete) e `useExpenseActions` (editar, excluir, duplicar). Usados pela rota `/expense/[id]` e pelo painel de Despesas na tela larga.
- **`CategoryTile`:** ícone da categoria na cor do grupo.

### Início (`home/`)

- **`MonthSummaryCard`:** gastos do mês até hoje, com a variação em relação ao mesmo período do mês anterior, a barra por grupo e a legenda. A legenda mede a própria largura: abaixo de 360 (`LEGEND_TWO_COLUMNS_MIN_WIDTH`) fica em uma coluna, para "Combustível" e "Manutenção" não quebrarem no meio; com mais espaço, duas.
- **`UpcomingRemindersCard`:** próximos vencimentos do veículo ativo. Atrasados e os que vencem em até 60 dias aparecem em laranja.
- **`RecentExpensesCard`:** últimas despesas, com link para o detalhe.

Os três mostram um `EmptyState` compacto quando não há dados.

### Vencimentos, relatórios e ajustes

- **`reminders/DueCard`:** card de Vencimentos com título, veículo, prazo, valor e selo. Agrupa as parcelas do IPVA. Os atrasados e os que vencem em até 60 dias mostram as ações "Marcar como pago" e "Adiar".
- **`reminders/PaidSection`:** "Pagos recentemente" no fim de Vencimentos. Fechada por padrão; o título mostra quantos são. Cada linha tem o veículo, o dia do pagamento, o valor e "Reabrir".
- **`reports/FuelPriceHistory`:** histórico do preço pago por litro, com chips por combustível, o menor preço, Último, Média e Maior e a lista das compras (regras em [business-rules.md](business-rules.md#histórico-do-preço-do-combustível-fuelpricesummaries)). Só aparece para veículos que usam combustível.
- **`reports/MonthlyBarChart`:** barras mensais em SVG (`react-native-svg`). O mês atual fica em destaque; a largura é medida com `onLayout`.
- **`settings/LocationSection`** (em `src/app/settings.tsx`): seção Localização, com os modos Desativado, Opcional e Sempre e o texto de cada um.
- **`settings/SettingsRow`:** linha de Ajustes com ícone, título, descrição e seta.
- **`settings/AboutContent`:** conteúdo de Sobre o app, usado na tela `/about` e no painel de Ajustes na tela larga.
- **`settings/ThemeCard`:** opção de tema com miniatura. "Automático" mostra metade clara e metade escura.
- **`welcome/welcomePages.ts`:** páginas das boas-vindas: apresentação e as quatro funcionalidades principais.

## Como criar um componente

1. **Pasta:** genérico (sem regra de negócio) vai em `ui/` ou `form/`; o resto vai na pasta da funcionalidade.
2. **Estilo:** cores pelo `useTheme()` e tamanhos pelos tokens. Estilos fixos em `StyleSheet.create` no fim do arquivo.
3. **Cálculos:** em `src/domain`, com teste. O componente só exibe.
4. **Acessibilidade:** `accessibilityRole`, `accessibilityLabel` em botões só de ícone, `accessibilityState` em itens selecionáveis e área de toque de pelo menos `minTouchSize`.
5. **Documentação:** um comentário curto em português acima do componente dizendo para que ele serve.
