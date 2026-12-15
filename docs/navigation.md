# Navegação

A navegação usa o **Expo Router**. As rotas ficam em `src/app/`: cada arquivo é uma tela e cada `_layout.tsx` define um navegador. Componentes, hooks e utilitários ficam nas outras pastas de `src/`, nunca dentro de `src/app/`.

As rotas são tipadas (`experiments.typedRoutes` no `app.json`), e um caminho que não existe dá erro de tipo. Os tipos ficam em `.expo/types` e são regenerados pelo servidor de desenvolvimento. Se a pasta de rotas mudar, reinicie com `pnpm exec expo start --clear`.

## Mapa de rotas

```
src/app/
├── _layout.tsx                 Stack raiz (tema, fontes, migrações, splash)
├── (tabs)/
│   ├── _layout.tsx             abas nativas (AppTabs)
│   ├── (home)/index.tsx        Início
│   ├── vehicles/index.tsx      Meus Veículos
│   ├── expenses/index.tsx      Despesas
│   ├── due-dates/index.tsx     Vencimentos
│   └── reports/index.tsx       Relatórios
├── settings.tsx                Ajustes
├── about.tsx                   Sobre o app
├── welcome.tsx                 Boas-vindas (tela cheia)
├── vehicle-picker.tsx          Trocar veículo (folha)
├── versions.tsx                Versões do app (folha)
├── vehicle/new.tsx             Novo veículo (modal)
├── vehicle/edit/[id].tsx       Editar veículo (modal)
├── expense/new.tsx             Nova despesa (modal)
├── expense/[id].tsx            Detalhe da despesa
├── expense/edit/[id].tsx       Editar despesa (modal)
├── fueling/new.tsx             Novo abastecimento (modal)
├── fueling/edit/[id].tsx       Editar abastecimento (modal)
├── charging/new.tsx            Nova recarga (modal)
├── charging/edit/[id].tsx      Editar recarga (modal)
└── reminder/postpone/[id].tsx  Adiar vencimento (modal)
```

Nas rotas `fueling/edit/[id]` e `charging/edit/[id]`, o `id` é o da **despesa**, não o do abastecimento. As duas usam o mesmo `EditFuelingScreen` (`src/components/fueling/FuelingScreens.tsx`), com `energy="fuel"` ou `energy="charge"`.

## Stack raiz (`src/app/_layout.tsx`)

| Rota                                 | Apresentação                                                                                                                            | Título                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `(tabs)`                             | tela comum, sem cabeçalho                                                                                                               | —                                   |
| `settings`, `about`                  | push                                                                                                                                    | Ajustes, Sobre o app                |
| `welcome`                            | `fullScreenModal`, sem cabeçalho                                                                                                        | —                                   |
| `vehicle-picker`                     | `formSheet` com `sheetAllowedDetents: 'fitToContents'`, alça visível; no Android, `sheetCornerRadius: 28`                               | — (sem cabeçalho)                   |
| `versions`                           | `formSheet` com `sheetAllowedDetents: [0.6, 1]` (abre em 60% e sobe até a tela toda), alça visível; no Android, `sheetCornerRadius: 28` | — (sem cabeçalho)                   |
| `expense/[id]`                       | push                                                                                                                                    | Despesa                             |
| `expense/new`, `expense/edit/[id]`   | `modal`                                                                                                                                 | Nova despesa, Editar despesa        |
| `fueling/new`, `fueling/edit/[id]`   | `modal`                                                                                                                                 | Abastecimento, Editar abastecimento |
| `charging/new`, `charging/edit/[id]` | `modal`                                                                                                                                 | Recarga, Editar recarga             |
| `vehicle/new`, `vehicle/edit/[id]`   | `modal`                                                                                                                                 | Novo veículo, Editar veículo        |
| `reminder/postpone/[id]`             | `modal`                                                                                                                                 | Adiar vencimento                    |

A opção padrão da Stack é `headerBackButtonDisplayMode: 'minimal'`, que mostra só a seta de voltar. Os modais de formulário põem um botão "Cancelar" (ícone `close`) no `headerLeft`.

## Abas (`src/components/navigation/AppTabs.tsx`)

As abas usam `NativeTabs` (`expo-router/native-tabs`) nas duas plataformas:

- **iOS:** `UITabBar` do sistema (Liquid Glass a partir do iOS 26), com o azul do app (`tintColor`) no item selecionado.
- **Android:** barra de navegação do Material 3, com fundo `surface2`, indicador `primarySoft` e rótulos em Inter.

A lista fica em `src/components/navigation/tabs.ts`:

| Aba         | Rota        | Ícone iOS (SF Symbol)                 | Ícone Android (Material Symbol) |
| ----------- | ----------- | ------------------------------------- | ------------------------------- |
| Início      | `(home)`    | `house.fill`                          | `home`                          |
| Veículos    | `vehicles`  | `car.fill`                            | `directions_car`                |
| Despesas    | `expenses`  | `list.bullet.rectangle.portrait.fill` | `receipt_long`                  |
| Vencimentos | `due-dates` | `calendar`                            | `event`                         |
| Relatórios  | `reports`   | `chart.bar.fill`                      | `bar_chart`                     |

Os ícones do Android vêm do `expo-symbols` (tipo `AndroidSymbol`, nomes em snake_case). Os do iOS precisam existir no iOS 16.4 (veja [design-system.md](design-system.md#como-adicionar-um-ícone)).

Cada aba tem uma `Stack` própria com as opções de `useTabStackOptions()` (`src/components/navigation/tabStackOptions.ts`), que dão o título grande no iOS (Space Grotesk Bold, encolhe ao rolar). O Início esconde o cabeçalho e desenha o próprio topo: o seletor de veículo e o botão de Ajustes.

### Cabeçalho das abas antes do iOS 26

Antes do iOS 26 não existe Liquid Glass, e o cabeçalho das abas ficava transparente sobre o conteúdo. Nessas versões, `useTabStackOptions()` acrescenta três opções:

| Opção                         | Valor                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| `headerTransparent`           | `true`: o conteúdo rola por baixo do cabeçalho                                                     |
| `headerBlurEffect`            | `systemChromeMaterialLight` no tema claro, `systemChromeMaterialDark` no escuro                    |
| `headerStyle.backgroundColor` | `bgTranslucent`, o `bg` do app com transparência (veja [design-system.md](design-system.md#cores)) |

- **iOS 26 em diante:** nada muda, e o próprio sistema desenha o cabeçalho com Liquid Glass.
- **Android:** também não muda.
- **Como detecta:** pela versão do sistema, com `isIOSBefore26` (`src/constants/appInfo.ts`): `Platform.OS === 'ios'` e `Platform.Version` menor que 26.
- **Rolagem:** como o cabeçalho fica por cima do conteúdo, toda tela de aba precisa rolar com `contentInsetAdjustmentBehavior="automatic"`. É isso que põe o início do conteúdo logo abaixo do cabeçalho. As telas atuais já fazem isso; vale também para os painéis lado a lado da tela larga.
- **Origem:** a solução é a mesma do app cunc, sem a detecção pelo `expo-glass-effect`, que não está instalado aqui.
- **Onde testar:** um simulador com iOS 18, por exemplo o iPhone 16 Pro (iOS 18.6). Role uma lista e confira se o conteúdo aparece borrado por baixo do título compacto.

## Ação principal da tela (`ScreenAction`)

`src/components/navigation/ScreenAction.tsx` coloca a ação principal da tela no lugar certo de cada plataforma:

- **iOS:** um `Stack.Toolbar.Button` no lado direito do cabeçalho, com o SF Symbol de `iosIcon`.
- **Android:** um botão flutuante (FAB) com o Material Symbol de `icon` e texto. Fica no canto inferior direito, com fundo `primarySoft`. A prop `collapsed` reduz o FAB ao ícone, por exemplo ao rolar a lista.

No Android o FAB é absoluto. Por isso ele deve ser renderizado **fora** do `ScrollView`, no nível da tela. Relatórios faz assim com o botão de exportar, e Despesas com "Nova despesa". Em Despesas, a ação aparece nos dois layouts (celular e tela larga).

```tsx
<ScreenAction
  icon="add"
  iosIcon="plus"
  label="Nova despesa"
  onPress={() => router.push('/expense/new')}
/>;
```

### Botão na barra vertical do iPhone Duo

A partir do iOS 27.1, o sistema pode levar botões do cabeçalho para a barra vertical. Pelo [Tech Talk da Apple](https://developer.apple.com/videos/play/tech-talks/111462/) e por uma [resposta no fórum](https://developer.apple.com/forums/thread/847182), o padrão é:

| Item             | Onde fica        |
| ---------------- | ---------------- |
| Com ícone        | Barra vertical   |
| Só texto         | Barra horizontal |
| View customizada | Barra horizontal |

- **Use `Stack.Toolbar.Button` com SF Symbol:** `headerRight` e `Stack.Toolbar.View` criam uma view customizada, e o botão fica no topo.
- **Filho direto:** deixe o `Stack.Toolbar.Button` diretamente dentro do `Stack.Toolbar`. No cabeçalho do iOS, o Expo Router lê as props dele para criar o item nativo.
- **Mantenha o texto (`label`):** o sistema o usa quando o botão vai para o menu de itens que não cabem.
- **`axisBehavior`:** muda esse padrão, mas as versões instaladas do `expo-router` (58.0.33) e do `react-native-screens` (4.30.1) ainda não têm essa opção.
- **Conferido:** no simulador do iPhone Duo (iOS 27.2), aberto na horizontal, os botões de Despesas e Relatórios ficam abaixo do Wi-Fi. O iOS decide a posição. Fechado e aberto em retrato ainda não foram conferidos.

## Tela larga

No iPhone Duo aberto, no Android dobrável aberto e em tablets, as telas passam a ter duas colunas. Despesas, Veículos e Ajustes viram lista + detalhe: tocar num item mostra o detalhe ao lado, sem navegar. As abas continuam as nativas. Detalhes em [foldables.md](foldables.md).

## Fluxos de navegação

- **Primeira abertura:** o Início abre `/welcome` se `welcomeSeen` for `false` e não houver veículo. Se já houver veículo, só marca as boas-vindas como vistas. No fim, as boas-vindas fazem `router.replace('/vehicle/new')` (sem veículo) ou `router.back()`. Ajustes › Sobre › "Conhecer o app" abre a tela de novo.
- **Trocar o veículo ativo:** o seletor do topo do Início abre `/vehicle-picker`. Tocar num veículo troca o ativo e faz `router.back()`. "Gerenciar veículos" fecha a folha e navega para `/vehicles`. Na aba Veículos, tocar num card também torna o veículo ativo.
- **Histórico de versões:** em Ajustes › Sobre, tocar na versão abre `/versions`, com as versões de `src/constants/releaseNotes.ts`. A instalada leva o selo "Atual".
- **Nova despesa:** `/expense/new` começa no veículo ativo. Com mais de um veículo, dá para escolher outro no formulário, sem mudar o ativo.
- **Nova despesa de combustível ou recarga:** no formulário de despesa, escolher Combustível ou Recarga mostra um atalho. Ele troca o modal por `/fueling/new` ou `/charging/new` (`router.replace`), com `vehicleId=<id>` para manter o veículo escolhido.
- **Duplicar despesa:** abre o formulário preenchido, com `duplicateOf=<id>`, e só grava ao salvar. Depois, volta para a tela de onde saiu.
  - **Despesa comum (`/expense/new`):** começa no veículo ativo, mesmo que a original seja de outro, com a data de agora e sem odômetro. Pagamento e observações não aparecem no formulário, mas são copiados da original.
  - **Abastecimento e recarga (`/fueling/new` e `/charging/new`):** começam no veículo ativo, com a data de agora e o odômetro atual dele. Se o ativo não usa essa energia, começam no da original. Também dá para trocar o veículo. Para os combustíveis, veja [business-rules.md](business-rules.md).
- **Editar despesa:** o detalhe escolhe a rota de edição pela categoria: `/expense/edit/[id]`, `/fueling/edit/[id]` ou `/charging/edit/[id]`.
- **Sem veículo:** as telas que precisam de veículo mostram um `EmptyState` com o botão para `/vehicle/new`.
