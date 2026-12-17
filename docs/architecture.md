# Arquitetura

## Visão geral

O KustoCar é um app Expo (SDK 58) em React Native com TypeScript. Funciona só no aparelho:

- os dados ficam num banco SQLite local;
- as preferências ficam num armazenamento chave-valor local;
- as fotos e comprovantes ficam numa pasta do app.

Não há servidor, login nem sincronização. Para levar os dados a outro aparelho, o app exporta e restaura um backup (veja [export-and-backup.md](export-and-backup.md)).

Toda a interface está em português do Brasil.

## Stack

| Área           | Biblioteca                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Framework      | `expo` ~58.1, `react-native` 0.88, `react` 19.3                                                                       |
| Navegação      | `expo-router` (rotas por arquivo), abas nativas `expo-router/native-tabs`, `react-native-screens`                     |
| Banco de dados | `expo-sqlite` + `drizzle-orm` (consultas e `useLiveQuery`), `drizzle-kit` (migrações)                                 |
| Estado global  | `zustand` com `persist`, gravado no `expo-sqlite/kv-store`                                                            |
| Formulários    | `react-hook-form` + `zod` 4 (`@hookform/resolvers/zod`)                                                               |
| Datas          | `date-fns` 4 com locale `pt-BR`                                                                                       |
| UI nativa      | `@expo/ui` (menu SwiftUI no iOS e Jetpack Compose no Android), `expo-symbols`                                         |
| Ícones         | `expo-symbols`: SF Symbols no iOS e Material Symbols no Android, nas telas e nas abas                                 |
| Fontes         | `@expo-google-fonts/inter` e `@expo-google-fonts/space-grotesk`                                                       |
| Gráficos       | `react-native-svg` (barras mensais)                                                                                   |
| Arquivos       | `expo-file-system`, `expo-document-picker`, `expo-image-picker`, `expo-sharing`, `expo-print`                         |
| Avisos         | `expo-notifications` (só notificações locais)                                                                         |
| Localização    | `expo-location` (posição em primeiro plano) e `expo-maps` (Apple Maps e Google Maps), veja [location.md](location.md) |
| Orientação     | `expo-screen-orientation` no Android (gira só em tela grande, veja [foldables.md](foldables.md))                      |
| Testes         | `jest` + `jest-expo`, `@testing-library/react-native`                                                                 |

## Pastas

```
kustocar/
├── app.json, eas.json, metro.config.js, babel.config.js, tsconfig.json, drizzle.config.ts
├── assets/            ícones e imagem da splash
├── drizzle/           migrações SQL geradas pelo drizzle-kit e migrations.js
├── docs/              esta documentação
└── src/
    ├── app/           rotas do Expo Router (cada arquivo é uma tela)
    ├── components/    componentes de UI e de cada funcionalidade
    ├── constants/     informações do app (versão, plataforma, links) e notas de versão
    ├── db/            cliente do banco, schema, repositórios e dados de exemplo
    ├── domain/        regras de negócio puras (sem React, sem banco), com testes
    ├── export/        exportação: CSV, backup JSON, restauração e PDF
    ├── files/         arquivos do app: salvar e localizar imagens e apagar as que ficaram sem uso
    ├── forms/         schemas zod dos formulários e conversões de valores
    ├── hooks/         hooks compartilhados (veículo ativo, layout largo e orientação)
    ├── notifications/ avisos de vencimento: agendamento por data e envio por km
    ├── store/         stores zustand persistidos
    └── theme/         tokens de design e hook de tema
```

O alias `@/` aponta para `src/` (`tsconfig.json`). As pastas `ios/` e `android/` são geradas pelo prebuild (Continuous Native Generation) e não devem ser editadas à mão. A pasta `android/` está no `.gitignore`. Mudanças nativas vão no `app.json` ou em config plugins.

## Camadas

```mermaid
flowchart TD
    Rotas["src/app<br/>telas e layouts"] --> Componentes["src/components"]
    Rotas --> Hooks["src/hooks"]
    Rotas --> Repos["src/db/repositories"]
    Rotas --> Export["src/export"]
    Rotas --> Notif["src/notifications"]
    Componentes --> Forms["src/forms"]
    Componentes --> Domain["src/domain"]
    Componentes --> Theme["src/theme"]
    Hooks --> Repos
    Hooks --> Store["src/store"]
    Forms --> Domain
    Repos --> Schema["src/db/schema + client"]
    Export --> Repos
    Export --> Domain
    Notif --> Repos
    Notif --> Domain
    Notif --> Store
    Theme --> Store
```

- **`src/app` (telas):** junta tudo. As telas leem dados com `useLiveQuery` sobre as consultas dos repositórios, chamam as funções de gravação e disparam a sincronização dos avisos quando algo muda nos vencimentos.
- **`src/components`:** componentes de UI genéricos (`ui/`, `form/`) e componentes de cada funcionalidade (`vehicles/`, `fueling/`, `home/`…). Veja [components.md](components.md).
- **`src/domain`:** funções puras com as regras do app: consumo, vencimentos, relatórios, formatação, backup, CSV. Não importam React nem o banco, só tipos do schema. São a parte mais testada do projeto. Veja [business-rules.md](business-rules.md).
- **`src/forms`:** schemas zod que validam e convertem o que a pessoa digita (texto) nos valores gravados (números, centavos, `null`).
- **`src/db`:** schema Drizzle, cliente SQLite e repositórios (consultas e gravações, com transações). Veja [database.md](database.md).
- **`src/store`:** preferências e o veículo ativo, com zustand. Veja [state.md](state.md).

## Fluxo de dados

1. **Leitura.** A tela chama um repositório que devolve uma consulta Drizzle, por exemplo `expensesQuery(vehicleId)`, e a passa para `useLiveQuery`. Quando a tabela muda, a tela é atualizada sozinha.
2. **Cálculo.** O resultado da consulta passa por funções de `src/domain`, como `buildReport`, `vehicleConsumption` e `dueItems`, antes de ir para os componentes.
3. **Gravação.** O formulário valida com zod e entrega os valores convertidos para a tela. A tela chama o repositório (`createExpense`, `updateVehicle`…), que grava numa transação síncrona.
4. **Efeitos.** Se a mudança afeta vencimentos, a tela chama `syncReminderNotifications()` para reagendar os avisos. Se pode mudar o odômetro, a gravação passa por `saveWithKmNotices()` (veja [notifications.md](notifications.md#avisos-por-km)).

## Inicialização (`src/app/_layout.tsx`)

1. `SplashScreen.preventAutoHideAsync()` segura a splash nativa.
2. Carrega as fontes (Inter 400/500/600/700, Space Grotesk 600/700) e roda as migrações (`useMigrations`).
3. Aplica o tema escolhido em Ajustes na UI nativa: `Appearance.setColorScheme(themeMode)`.
4. Com as migrações aplicadas:
   - em desenvolvimento (`__DEV__`), cria os dados de exemplo se o banco estiver vazio (`seedIfEmpty`);
   - sempre reagenda os avisos (`syncReminderNotifications`);
   - apaga as imagens sem uso (`cleanUnusedImages`).
     O layout também trata o toque nos avisos de vencimento (`useReminderNotificationTaps`) e aplica a regra de orientação (`useOrientationPolicy`).
5. Com fontes e banco prontos, esconde a splash. Se a migração falhar, mostra a mensagem de erro no lugar do app.
6. Monta o `ThemeProvider` do React Navigation com as cores e fontes do app e a `Stack` raiz (veja [navigation.md](navigation.md)).

## Convenções

- **Dinheiro:** inteiro em centavos (`amountCents`). O preço por litro ou kWh fica em milésimos de real (`pricePerUnitMilli`: R$ 6,299 → 6299). Os campos de preço aceitam duas casas. Um preço já salvo com três só muda se a pessoa editar o campo. Nos textos, `formatPriceMilli` mostra duas casas (R$ 4,19) e só inclui a terceira quando ela não é zero (R$ 6,299). O CSV mantém o próprio formato.
- **Datas:** texto em horário local. `'yyyy-MM-dd'` para dia e `"yyyy-MM-dd'T'HH:mm"` para dia e hora. Comparar como texto funciona porque o formato é ordenável.
- **Rótulos:** os valores do banco ficam em português sem acento (`'combustivel'`, `'hibrido_plugin'`). Os textos da tela vêm de `src/domain/labels.ts`.
- **Formatação:** sempre pelas funções de `src/domain/format.ts` (`formatCents`, `formatKm`, `formatConsumption`…). Não formate números direto na tela.
- **Comentários:** em português, explicando o porquê.
- **Formatação de código:** sem Prettier. O projeto segue o ESLint do Expo.
- **Pacotes:** instale com `pnpm exec expo install` para pegar a versão compatível com o SDK.
- **Acessibilidade:** botões têm `accessibilityRole` e `accessibilityLabel`. Áreas de toque têm no mínimo 44 pt (`minTouchSize`).

## Testes

- Ficam em pastas `__tests__` ao lado do código:
  - `src/domain/__tests__`: a maior parte;
  - `src/forms/__tests__`;
  - `src/components/ui/__tests__`;
  - `src/components/expenses/__tests__`: veículo, odômetro e "Lembrar da próxima" no formulário de despesa;
  - `src/components/vehicles/__tests__`: foto do veículo e a volta ao ícone;
  - `src/files/__tests__` e `src/export/__tests__`: imagens e backup quando a pasta do app muda, e limpeza sem apagar imagens em uso;
  - `src/notifications/__tests__`: envio dos avisos por km;
  - `src/components/fueling/__tests__`: veículo e combustível ao duplicar um abastecimento;
  - `src/theme/__tests__`.
- `jest.setup.ts` troca o `expo-sqlite/kv-store` por um mapa em memória, porque o módulo nativo não existe no Jest.
- As regras novas entram em `src/domain` com testes. As telas são verificadas no simulador e no emulador.

## Configuração nativa (`app.json`)

- **Identificadores:** `com.anthonyoliveira.kustocar` no iOS e no Android. Scheme `kustocar`.
- **Ícones:** o iOS usa o arquivo do Icon Composer `assets/icon/kustocar.icon`. O Android usa um ícone adaptativo (fundo `#1A4FE0`, foreground e versão monocromática).
- **Orientação:** `"orientation": "portrait"`. No iOS isso basta: o iPhone fica em retrato e o iPhone Duo aberto gira pelo próprio sistema. No Android, `useOrientationPolicy` destrava a rotação em tela grande (veja [foldables.md](foldables.md)).
- **Splash:** `expo-splash-screen` com `assets/splash-logo.png` (logo e nome em branco), 200 de largura, fundo `#1A4FE0` nos dois temas.
- **Plugins:**
  - `expo-image-picker`, com os textos de permissão de fotos e câmera (sem microfone);
  - `expo-notifications`, sem notificações remotas;
  - `expo-location`, com o texto de permissão "em uso" (declara as permissões de localização), e `expo-maps`, sem opções;
  - `expo-sqlite`, `expo-font`, `expo-sharing`, `@react-native-community/datetimepicker`.
- **iOS 17:** `ios.deploymentTarget: "17.0"`, exigido pelo `expo-maps`.
- **Google Maps no Android:** a chave fica em `android.config.googleMaps.apiKey`. Sem ela, ou com uma restrição que não bate com o app instalado, o mapa fica em branco (veja [location.md](location.md#google-maps-no-android)).
- **Rotas tipadas:** `experiments.typedRoutes: true`. Os tipos são gerados em `.expo/types` pelo servidor de desenvolvimento.
- **SQL nas migrações:** `metro.config.js` aceita a extensão `.sql` e `babel.config.js` usa `inline-import` para importar as migrações como texto.

## Build

O projeto usa `expo-dev-client`. Para gerar a development build, rode `pnpm exec expo run:ios` / `pnpm exec expo run:android` ou `eas build --profile development`. Mudanças no `app.json` ou em módulos nativos (splash, ícones, plugins) só aparecem depois de uma build nova. Perfis e publicação: [build-eas.md](build-eas.md).
