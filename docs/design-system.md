# Design System

Os tokens ficam em `src/theme/tokens.ts`, e o hook `useTheme()` (`src/theme/useTheme.ts`) entrega as cores do tema atual. Os componentes base estão em `src/components/ui/`. O catálogo completo está em [components.md](components.md).

**Regra geral:** nada de cor, fonte ou espaçamento escrito à mão nas telas. Use os tokens, os componentes `Text`, `Card`, `Button`… e as funções de formatação de `src/domain/format.ts`.

## Tema

- **Modos:** há três, escolhidos em Ajustes › Aparência: `auto` (segue o sistema), `light` e `dark`. Ficam em `useSettingsStore.themeMode`.
- **`useTheme()`:** devolve `{ scheme, colors }`. Com `auto`, usa `useColorScheme()` do React Native.
- **UI nativa:** `src/app/_layout.tsx` chama `Appearance.setColorScheme(themeMode)` para que abas, cabeçalhos, teclado e seletores nativos sigam o tema escolhido.
- **React Navigation:** recebe um tema próprio, com `primary`, `bg`, `text`, `border` e as fontes do app.
- **Ao abrir:** a preferência é lida de forma síncrona do kv-store, então o app não pisca no tema errado.

```tsx
const { colors } = useTheme();
<View style={{ backgroundColor: colors.surface, borderColor: colors.border }} />;
```

## Cores

Os tokens têm o mesmo nome nos dois temas. O tipo `ColorToken` é a lista de nomes, e as props de cor dos componentes (`color`, `background`) recebem um token, não um hexadecimal.

| Token           | Claro                      | Escuro                  | Uso                                                                                                                                             |
| --------------- | -------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg`            | `#F4F6F8`                  | `#0D1015`               | Fundo das telas                                                                                                                                 |
| `bgTranslucent` | `rgba(244, 246, 248, 0.8)` | `rgba(13, 16, 21, 0.5)` | Fundo do cabeçalho das abas antes do iOS 26, sob o desfoque do sistema (veja [navigation.md](navigation.md#cabeçalho-das-abas-antes-do-ios-26)) |
| `surface`       | `#FFFFFF`                  | `#161A21`               | Cards, campos                                                                                                                                   |
| `surface2`      | `#EEF1F4`                  | `#1E232B`               | Fundo secundário, trilhos de barras, segmented control                                                                                          |
| `border`        | `#E1E5EA`                  | `#2A3039`               | Bordas e divisórias                                                                                                                             |
| `text`          | `#11151B`                  | `#ECEFF3`               | Texto principal                                                                                                                                 |
| `textMuted`     | `#596270`                  | `#9AA3AF`               | Texto secundário, legendas                                                                                                                      |
| `primary`       | `#1A4FE0`                  | `#6693FF`               | Ações, seleção, destaques                                                                                                                       |
| `onPrimary`     | `#FFFFFF`                  | `#0A0F1C`               | Texto sobre `primary`                                                                                                                           |
| `primarySoft`   | `#E3EBFF`                  | `#13245A`               | Botão secundário, chips selecionados, fundo de ícones                                                                                           |
| `warning`       | `#B54A00`                  | `#FF9A1F`               | Atrasado, vence logo, ação de excluir discreta                                                                                                  |
| `warningSoft`   | `#FFEEDD`                  | `#3D2508`               | Fundo de selos de aviso                                                                                                                         |
| `success`       | `#0C7444`                  | `#2FD27A`               | Em dia, variação positiva                                                                                                                       |
| `successSoft`   | `#DDF5E8`                  | `#0B3220`               | Fundo de selos de sucesso                                                                                                                       |
| `danger`        | `#C62828`                  | `#FF6B6B`               | Erros de campo, botão destrutivo                                                                                                                |

### Cores das categorias

As 11 categorias de despesa formam 6 grupos (`src/domain/categories.ts`). Cada grupo tem uma cor, usada em gráficos, ícones e na barra de categorias.

| Grupo              | Categorias                             | Token            | Claro     | Escuro    |
| ------------------ | -------------------------------------- | ---------------- | --------- | --------- |
| Combustível        | combustivel                            | `catFuel`        | `#1A4FE0` | `#6693FF` |
| Recarga            | recarga                                | `catCharge`      | `#2F9E44` | `#51CF66` |
| Manutenção         | manutencao                             | `catMaintenance` | `#E8730A` | `#FF9A1F` |
| Seguro             | seguro                                 | `catInsurance`   | `#0A9483` | `#19D3BC` |
| Impostos e pedágio | ipva, licenciamento, pedagio           | `catTaxes`       | `#7A44E0` | `#A070FF` |
| Outros             | multa, estacionamento, lavagem, outros | `catOther`       | `#8A93A0` | `#6B7380` |

Os tipos de vencimento usam a cor do grupo correspondente (`reminderColors` em `src/components/ui/icons.ts`): IPVA e licenciamento em `catTaxes`, seguro em `catInsurance`, revisão em `catMaintenance`, outro em `catOther`.

## Tipografia

Duas famílias, carregadas no layout raiz:

- **Space Grotesk:** títulos e valores em dinheiro.
- **Inter:** texto corrido, rótulos e legendas.

| Variante  | Fonte                  | Tamanho / altura da linha | Uso                                  |
| --------- | ---------------------- | ------------------------- | ------------------------------------ |
| `title`   | Space Grotesk Bold     | 28 / 34                   | Títulos de tela (boas-vindas, Sobre) |
| `heading` | Space Grotesk SemiBold | 20 / 26                   | Títulos de seção e de card           |
| `body`    | Inter Regular          | 16 / 22                   | Texto padrão                         |
| `label`   | Inter SemiBold         | 14 / 20                   | Botões, chips, rótulos de campo      |
| `caption` | Inter Medium           | 12 / 16                   | Legendas, textos de apoio, selos     |
| `money`   | Space Grotesk Bold     | 24 / 30, `tabular-nums`   | Valores (`MoneyText`)                |

Use sempre o componente `Text`:

```tsx
<Text variant="heading">Próximos vencimentos</Text>
<Text variant="caption" color="textMuted">Vence 06/12</Text>
```

Os nomes das fontes estão em `fonts` (por exemplo `fonts.groteskBold`), para os casos que precisam de `fontFamily` direto, como cabeçalhos nativos e abas do Android.

## Espaçamento

| Token          | Valor                                             |
| -------------- | ------------------------------------------------- |
| `spacing.xs`   | 4                                                 |
| `spacing.sm`   | 8                                                 |
| `spacing.md`   | 12                                                |
| `spacing.lg`   | 16 (margem lateral das telas, `gap` entre blocos) |
| `spacing.xl`   | 20                                                |
| `spacing.xxl`  | 24                                                |
| `spacing.xxxl` | 32                                                |

As telas com lista usam `padding: spacing.lg`, `gap: spacing.lg` e um `paddingBottom` maior, para o conteúdo não ficar atrás das abas ou do FAB.

## Bordas arredondadas e toque

| Token           | Valor | Uso                                |
| --------------- | ----- | ---------------------------------- |
| `radius.card`   | 18    | Cards, linhas da folha de veículos |
| `radius.button` | 16    | Botões, FAB                        |
| `radius.field`  | 14    | Campos de texto                    |
| `radius.chip`   | 999   | Chips e selos (pílula)             |
| `minTouchSize`  | 44    | Altura mínima de áreas de toque    |

O `IconTile` arredonda em 30% do próprio tamanho.

## Ícones

Todos os ícones vêm do `expo-symbols`: SF Symbols no iOS e Material Symbols no Android. Ele substituiu o `@expo/vector-icons`, que o [guia do Expo](https://docs.expo.dev/guides/icons/) não recomenda mais. Cada plataforma usa os próprios ícones, por isso o desenho muda entre elas.

| Onde                          | Como informar o ícone                                                                                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Telas e componentes           | `Icon` (`src/components/ui/Icon.tsx`) ou a prop `icon` de `Button`, `IconButton`, `IconTile`, `EmptyState` e `SettingsRow`. O nome é um `IconName`: o do Material Symbol, em snake_case |
| Ação da tela (`ScreenAction`) | `icon` (Material Symbol, Android) e `iosIcon` (SF Symbol, iOS); veja [navigation.md](navigation.md#ação-principal-da-tela-screenaction)                                                 |
| Abas                          | `androidIcon` e `iosIcon` em `tabs.ts`; veja [navigation.md](navigation.md)                                                                                                             |

```tsx
<Icon name="directions_car" size={24} color={colors.primary} />
<Button label="Nova despesa" icon="add" onPress={create} />
```

O mapa `iosSymbols`, em `Icon.tsx`, liga cada Material Symbol ao SF Symbol. Só os nomes desse mapa são aceitos como `IconName`.

`src/components/ui/icons.ts` escolhe os ícones de cada tipo de dado:

- `categoryIcons`: um por categoria de despesa (combustível `local_gas_station`, recarga `ev_station`, manutenção `build`…);
- `reminderIcons`: um por tipo de vencimento;
- `vehicleIcons`: carro `directions_car`, moto `two_wheeler`, utilitário `local_shipping`.

Ícones decorativos ficam dentro de um `IconTile`, que os esconde do leitor de tela. O texto ao lado já descreve o item.

### Escolhas no iOS

Alguns Material Symbols não têm um SF Symbol equivalente que funcione desde o iOS 16.4:

| Uso                    | Android                   | iOS                                                                                      |
| ---------------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| Multa                  | `gavel` (martelo de juiz) | `light.beacon.max.fill` (sirene)                                                         |
| Pedágio                | `toll` (moedas)           | `road.lanes` (estrada)                                                                   |
| Lavagem                | `local_car_wash`          | `bubbles.and.sparkles.fill` (bolhas)                                                     |
| Recarga                | `ev_station`              | `bolt.car.fill`; `ev.charger` exige iOS 17                                               |
| Utilitário             | `local_shipping`          | `box.truck.fill`; `truck.box.fill` exige iOS 17                                          |
| Moto                   | `two_wheeler`             | `motorcycle.fill` no iOS 18 ou mais novo; `bicycle` antes dele (`scooter` é um patinete) |
| Despesas (telas e aba) | `receipt_long`            | `list.bullet.rectangle.portrait.fill`; `receipt.fill` exige iOS 18.2                     |
| Nada a vencer          | `event_available`         | `checkmark.circle`; `calendar.badge.checkmark` exige iOS 17                              |
| Exportar relatório     | `file_export`             | `arrow.up.doc.fill`; `arrow.up.document.fill` exige iOS 18                               |

### Tamanho no iOS

O SF Symbol ocupa a caixa inteira, e o Material Symbol já tem folga no desenho. Por isso setas, "+", "x" e "✓" ficariam grandes demais no iOS. O mapa `iosScale` reduz só esses ícones, e uma margem mantém o espaço deles no layout.

### Como adicionar um ícone

1. Escolha o Material Symbol em [fonts.google.com/icons](https://fonts.google.com/icons) e o SF Symbol no app SF Symbols, da Apple.
2. Confira no app SF Symbols se ele existe no iOS 16.4. **O TypeScript aceita símbolos mais novos, mas eles não aparecem em versões antigas do iOS.** Se não houver opção compatível, escolha pela versão do iOS, como em `hasMotorcycle`.
3. Inclua o par em `iosSymbols`. Para o `ScreenAction` e as abas, informe os nomes direto neles; a regra da versão é a mesma.
4. Veja o ícone nas duas plataformas. Se um traço simples ficar grande no iOS, ajuste-o em `iosScale`.

### Limitações no Android

Pelo código do `expo-symbols` 58.0.5 (ainda não testado no app):

- **Fonte grande:** o desenho acompanha o tamanho de fonte do sistema, mas a caixa não. O ícone pode ficar desalinhado.
- **Carregamento:** cada ícone deixa um espaço vazio até confirmar que a fonte carregou. Ele pode piscar ao abrir uma tela.

## Padrões visuais

- **Cards:** fundo `surface` com borda `border`. O selecionado (veículo ativo) tem borda `primary` de 2 pt. A variante `accent` usa fundo `primarySoft`.
- **Listas:** dentro de um `Card divided`, com linhas finas entre os itens.
- **Botões:**
  - `primary`: a ação principal;
  - `secondary` (fundo `primarySoft`): ações de apoio;
  - `dashed`: adicionar ou anexar;
  - `outlineDestructive`: excluir sem chamar atenção;
  - `destructive` (fundo `danger`): confirmações destrutivas.
- **Estados vazios:** sempre com `EmptyState`. Use `size="compact"` dentro de cards.
- **Valores:** `MoneyText` com algarismos de largura fixa, para alinhar colunas.
- **Selos:** `Badge` com os tons `neutral`, `primary`, `warning` e `success`.
- **Splash:** logo branco com "KustoCar" abaixo, sobre `#1A4FE0`, igual nos dois temas.

### Interruptores

O `SwitchRow` usa o `Switch` do React Native:

| Parte                  | Cor                                              |
| ---------------------- | ------------------------------------------------ |
| Trilho ligado          | `primary`                                        |
| Trilho desligado       | `border`                                         |
| Bolinha (`thumbColor`) | `#FFFFFF`, nos dois temas e nas duas plataformas |

- **Cor fixa:** a bolinha não usa um token. O `onPrimary` não serve aqui, porque é escuro (`#0A0F1C`) no tema escuro.
- **iOS:** definir `thumbColor` [remove a sombra da bolinha](https://reactnative.dev/docs/switch#thumbcolor).
