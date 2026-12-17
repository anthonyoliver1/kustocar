# Build e publicação com EAS

Checklist para gerar e publicar o KustoCar no iOS e no Android com o EAS.
Os comandos usam `pnpm dlx eas-cli@latest`, sem instalar nada globalmente.

## 1. Uma vez só

- [ ] **Contas.**
  - Conta Expo (expo.dev).
  - Apple Developer Program (US$ 99/ano), para TestFlight e App Store.
  - Google Play Console (US$ 25, uma vez), para a Play Store.
- [ ] **Entrar no EAS:** `pnpm dlx eas-cli@latest login`. Confira com `pnpm dlx eas-cli@latest whoami`.
- [ ] **Ligar o projeto ao EAS:** `pnpm dlx eas-cli@latest init`.
  - Isso grava `extra.eas.projectId` (e `owner`) no `app.json`.
  - Faça commit dessa mudança.
- [ ] **Conferir os identificadores no `app.json`.** Eles não podem mudar depois da primeira publicação.
  - `ios.bundleIdentifier`: `com.anthonyoliveira.kustocar`
  - `android.package`: `com.anthonyoliveira.kustocar`
- [ ] **Números de build:** ficam no EAS (`cli.appVersionSource: "remote"` no `eas.json`).
  - O perfil `production` aumenta sozinho o `buildNumber` (iOS) e o `versionCode` (Android).
  - A versão que aparece para o usuário (`version` no `package.json` e no `app.json`) é trocada pela skill `changelog-version` (veja a seção 2).
- [ ] **Play Store.** Crie o app no Play Console antes do primeiro envio.
  - Gere uma chave de conta de serviço do Google (JSON) para o `eas submit`.
  - Guarde a chave fora do Git: acrescente o nome do arquivo ao `.gitignore`.
  - Aponte para ela em `submit.production.android.serviceAccountKeyPath` no `eas.json`.

- [ ] **Chave do Google Maps (Android).** O mapa da localização usa o Google Maps.
  - Cadastre, na restrição da chave, o SHA-1 do keystore de release e o do Play App Signing, além do de debug.
  - Sem isso, o app instalado pela loja mostra o mapa em branco.
  - Passo a passo e SHA-1 atuais: [location.md](location.md#google-maps-no-android).

## 2. Antes de cada build

- [ ] **Verificações:**
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm exec expo-doctor`
- [ ] **Versão:** para uma versão nova nas lojas, peça à skill `changelog-version` para preparar a versão. Ela segue o "Perfil de release" do `AGENTS.md`:
  - sobe `version` no `package.json` e no `app.json` (ex.: 1.0.0 → 1.1.0);
  - escreve a seção da versão no `CHANGELOG.md`;
  - acrescenta a versão no topo de `src/constants/releaseNotes.ts`, com resumo e destaques para quem usa o app. É o que aparece em Ajustes › Sobre › Versões.

  O teste `src/constants/__tests__/releaseNotes.test.ts` falha se a versão do `app.json` não tiver entrada nas notas.
- [ ] **Git:** tudo commitado. O EAS envia o estado do repositório.

## 3. Perfis de build (`eas.json`)

| Perfil        | Para quê                                                                                                   | Comando                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `development` | App de desenvolvimento com o `expo-dev-client`, para testar notificações e módulos nativos fora do Expo Go | `pnpm dlx eas-cli@latest build --profile development --platform android` (ou `ios`) |
| `preview`     | Teste interno (APK no Android, ad hoc no iOS), instalado por link                                          | `pnpm dlx eas-cli@latest build --profile preview --platform all`                    |
| `production`  | Versão das lojas                                                                                           | `pnpm dlx eas-cli@latest build --profile production --platform all`                 |

- **iPhone físico** (`development` e `preview`): cadastre o aparelho antes com `pnpm dlx eas-cli@latest device:create`.
- **Usar o build de desenvolvimento:** instale o app e rode `pnpm exec expo start --dev-client`.

## 4. Envio para as lojas

- [ ] **iOS:** `pnpm dlx eas-cli@latest submit --platform ios --latest`.
  - O build vai para o TestFlight em 10 a 15 minutos.
  - A publicação na App Store é feita no App Store Connect.
- [ ] **Android:** `pnpm dlx eas-cli@latest submit --platform android --latest`.
  - O primeiro envio de um app novo vai para a faixa de teste interno.
  - A promoção para produção é feita no Play Console.
- [ ] **Material das lojas:**
  - Ícone da Play Store: `assets/icon/play-store.png` (512 × 512).
  - Também são necessários capturas de tela, descrição e política de privacidade.
  - Os dados ficam só no aparelho, mas o app usa câmera, fotos e notificações.

## 5. Teste num aparelho antes de publicar

Estes pontos não dão para conferir por completo no Expo Go:

- [ ] **Android:** o app ainda não foi rodado.
  - Abas Material, FAB, menus do `@expo/ui`, seletores de data e hora.
  - Barra de status nos temas claro e escuro.
- [ ] **Notificações:**
  - O pedido de permissão aparece.
  - Os avisos de 7 dias e 1 dia chegam no horário de Ajustes.
  - O ícone pequeno do Android sai branco.
- [ ] **Splash:** fundo claro ou escuro conforme o sistema, com o ícone no centro.
- [ ] **Ícones:**
  - iOS: `kustocar.icon`, nas variações claro, escuro e tingido.
  - Android: ícone adaptativo e monocromático.
- [ ] **Câmera e galeria:** textos de permissão em português.
- [ ] **Localização:** permissão "em uso" em português; o mapa aparece com o pino (Android com a chave de release); negar a permissão não impede salvar o abastecimento.
- [ ] **Exportar CSV, backup JSON e restaurar backup** num aparelho real.
- [ ] **Instalação limpa:** sem os dados de exemplo, que só entram em desenvolvimento (`__DEV__`).
