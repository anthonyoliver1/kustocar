This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) in the other folders of `src/`, never inside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Perfil de release

- **Changelog:** `CHANGELOG.md` (pt-BR, Keep a Changelog)
- **Política de versão:** política de apps da skill
- **Fontes de versão:** `package.json` (version), `app.json` (expo.version)
- **Números de build:** gerenciados pelo EAS (`appVersionSource: "remote"`, `autoIncrement` no perfil production) — não ficam no repositório
- **Sincronização:** `ios/` e `android/` são gerados (CNG) e ignorados pelo Git; nunca editar nem recriar essas pastas para sincronizar versão. Na CLI do SDK 58 (conferido na 58.1.22), `expo prebuild` sem opções já apaga e recria as duas, como `--clean`: não rodar nenhum dos dois. Quando for preciso aplicar o `app.json` às pastas existentes, usar `npm run build:native` (`expo prebuild --no-install --no-clean`)
- **Notas no app:** `src/constants/releaseNotes.ts` — campos obrigatórios: version, date (`yyyy-MM-dd`), summary (uma frase, não vazia), highlights (lista não vazia). Entrada nova no topo da lista; texto em pt-BR, para quem usa o app, coerente com a seção do CHANGELOG. Aparece em Ajustes › Sobre › Versões.
- **Verificações:** `npx jest src/constants`, `npx tsc --noEmit`, `npx expo lint`
