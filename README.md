<p align="center">
  <img src="assets/icon/logo-rounded.svg" alt="Logo do KustoCar" width="128" height="128">
</p>

<h1 align="center">KustoCar</h1>

App para controlar os gastos com veículos: despesas, abastecimentos e recargas, vencimentos (IPVA, licenciamento, seguro, revisão) e relatórios. Tudo fica no aparelho, sem servidor, sem conta e sem sincronização. Para levar os dados a outro aparelho, o app exporta e restaura um backup.

Feito com Expo (SDK 58) e React Native, para iOS e Android. A interface é toda em português do Brasil.

## Funcionalidades

- Carros, motos e utilitários a combustão, híbridos, híbridos plug-in e elétricos, com foto, documentos e vencimentos.
- Despesas em 11 categorias, com comprovante, local, odômetro e itens. Contas que se repetem (mensal, trimestral ou anual) são lançadas sozinhas ao abrir o app.
- Abastecimentos e recargas com consumo médio, custo por km, autonomia e comparação etanol × gasolina, e a localização opcional de onde você abasteceu, com mapa para confirmar.
- Vencimentos com "Lembrar da próxima" por data ou por km e avisos locais antes do prazo.
- Relatórios de 3, 6 ou 12 meses com gastos por mês e por categoria, comparação com o mês anterior, km rodados e custo por km, exportados em PDF. Também mostram o histórico do preço pago por litro e o menor preço.
- Planilha CSV das despesas e backup completo em JSON, com as fotos.
- Tema claro, escuro ou automático e layout em duas colunas em tablets e dobráveis abertos.

O histórico de cada versão está no [CHANGELOG.md](CHANGELOG.md).

## Stack

| Área        | Biblioteca                                               |
| ----------- | -------------------------------------------------------- |
| Framework   | Expo SDK 58, React Native 0.88, React 19, TypeScript     |
| Navegação   | Expo Router, com abas nativas                            |
| Dados       | `expo-sqlite` + Drizzle ORM (migrações em `drizzle/`)    |
| Estado      | Zustand, persistido no `expo-sqlite/kv-store`            |
| Formulários | React Hook Form + Zod                                    |
| Gráficos    | `react-native-svg`                                       |
| Avisos      | `expo-notifications` (só notificações locais)            |
| Localização | `expo-location` e `expo-maps` (Apple Maps e Google Maps) |
| Testes      | Jest com `jest-expo` e Testing Library                   |

A lista completa e as convenções estão em [docs/architecture.md](docs/architecture.md).

## Como rodar

Requisitos: Node.js (versão LTS) e pnpm. Para compilar no próprio computador, Xcode (iOS) ou Android Studio (Android). Sem eles, a development build pode ser gerada na nuvem pelo EAS.

O app usa módulos nativos que não vêm no Expo Go, então precisa de uma development build (`expo-dev-client`).

1. Instale as dependências:

   ```bash
   pnpm install
   ```

2. Compile e instale a development build num aparelho ou simulador (escolha o destino quando o comando perguntar):

   ```bash
   pnpm ios
   ```

   ```bash
   pnpm android
   ```

   Ou gere a build pelo EAS (detalhes em [docs/build-eas.md](docs/build-eas.md)):

   ```bash
   pnpm dlx eas-cli@latest build --profile development --platform ios
   ```

3. Com a build instalada, inicie o servidor de desenvolvimento:

   ```bash
   pnpm start
   ```

## Comandos

| Comando                           | Para quê                                                                    |
| --------------------------------- | --------------------------------------------------------------------------- |
| `pnpm start`                      | Servidor de desenvolvimento para a development build                        |
| `pnpm ios` / `pnpm android`       | Compila e instala a development build                                       |
| `pnpm lint`                       | ESLint (configuração do Expo)                                               |
| `pnpm typecheck`                  | TypeScript sem gerar arquivos                                               |
| `pnpm test`                       | Testes com Jest                                                             |
| `pnpm db:generate`                | Gera a migração a partir de `src/db/schema.ts`                              |
| `pnpm build:native`               | Aplica o `app.json` às pastas `ios/` e `android/` existentes, sem apagá-las |
| `pnpm exec expo install <pacote>` | Instala um pacote na versão compatível com o SDK                            |

Rode lint, typecheck e testes antes de considerar uma tarefa pronta.

As pastas `ios/` e `android/` são geradas (Continuous Native Generation) e ficam fora do Git. Não as edite à mão: configure o comportamento nativo no `app.json` e nos config plugins. Não rode `expo prebuild` sem opções, porque ele apaga e recria as duas pastas; use `pnpm build:native`.

## Estrutura

```text
src/
  app/            rotas do Expo Router (cada arquivo é uma tela)
  components/     componentes de UI, formulários e telas
  db/             cliente SQLite, schema do Drizzle, repositórios e dados iniciais
  domain/         regras de negócio puras (consumo, vencimentos, relatórios, formatação)
  export/         CSV, backup e PDF do relatório
  files/          fotos e comprovantes
  forms/          esquemas de formulário (Zod)
  hooks/          hooks compartilhados
  notifications/  agendamento dos avisos locais
  store/          stores do Zustand
  theme/          tokens de cor, tipografia e espaçamento
  constants/      informações do app e notas de versão
drizzle/          migrações SQL geradas
docs/             documentação do projeto
```

## Documentação

A pasta [docs/](docs/README.md) tem a arquitetura, a navegação, o design system, o banco de dados, as regras de negócio, os avisos, a localização, a exportação e o checklist de build e publicação.

## Versões e publicação

- A versão pública fica em `package.json` e `app.json` (`expo.version`). Os números de build ficam no EAS.
- Cada versão tem uma seção no [CHANGELOG.md](CHANGELOG.md) e uma entrada em `src/constants/releaseNotes.ts`, que aparece em Ajustes › Sobre › Versões.
- Build e envio para as lojas: [docs/build-eas.md](docs/build-eas.md).
