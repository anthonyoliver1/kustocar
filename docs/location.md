# Localização no abastecimento

Quem abastece ou recarrega pode registrar onde foi, sem digitar. A pessoa controla isso em **Ajustes › Localização** e, no formulário de Abastecimento (a Recarga usa o mesmo formulário), no botão **Usar localização**, com um mapa para confirmar o ponto.

A localização é lida só em primeiro plano (permissão "em uso"), fica no aparelho e só sai dele se a pessoa compartilhar um backup.

## Ajuste (`locationMode`)

Guardado no `useSettingsStore` (veja [state.md](state.md)). Padrão: `off`.

| Modo       | Rótulo     | Botão "Usar localização" ao criar                               |
| ---------- | ---------- | --------------------------------------------------------------- |
| `off`      | Desativado | Começa desligado                                                |
| `optional` | Opcional   | Começa como a pessoa o deixou da última vez (`lastUseLocation`) |
| `always`   | Sempre     | Começa ligado                                                   |

- **Nunca travado:** o ajuste só define como o botão começa. Em qualquer modo, ao criar ou editar, a pessoa liga e desliga à vontade.
- **Última escolha:** só no Opcional cada mudança do botão grava `lastUseLocation`. Em Desativado e Sempre, mudar o botão vale só para aquele abastecimento. Se a permissão for negada, ela volta a `false`, para o botão não abrir ligado e pedir a permissão de novo a cada vez.
- **Valor inicial** (`initialUseLocation`):
  - ao **criar**: `always` → ligado; `optional` → a última escolha; `off` → desligado;
  - ao **editar**: ligado só se o registro já tem coordenadas, qualquer que seja o ajuste. A edição nunca captura a posição sozinha.
- **Permissão:** escolher Opcional ou Sempre em Ajustes não pede permissão. Ela é pedida no formulário, ao ligar o botão.

## Fluxo no formulário (`LocationField`)

1. **Ao ligar** (ou ao abrir com o botão já ligado): pede a permissão em uso (`Location.requestForegroundPermissionsAsync`).
2. **Confere se a localização do aparelho está ligada** (`hasServicesEnabledAsync`). Desligada, no Android abre o diálogo do sistema para ligá-la (`enableNetworkProviderAsync`); no iOS, ou se a pessoa recusar, mostra o estado `disabled`.
3. **Pino na hora:** a última posição do aparelho (`getLastKnownPositionAsync`), se tiver até 2 minutos e precisão de até 100 m. O estado fica `refining`.
4. **Posição precisa:** `getCurrentPositionAsync` com `Accuracy.High` (GPS), esperando até 20 s. Ela substitui o pino, a menos que a pessoa já tenha tocado no mapa.
5. **Mostra o mapa** com o pino. Tocar no mapa move o pino (`onMapClick`) e vale como confirmação.
6. **Ao salvar**, grava `latitude` e `longitude`. Botão desligado ou sem posição grava `null`.

**Por que `High` e não `Balanced`:** no Android, `Balanced` vira a prioridade "balanced power" do provedor fused, que usa Wi-Fi e rede celular e **não liga o GPS**. O erro fica na casa de 100 m, o bastante para marcar o posto vizinho. Sem localização por rede (emulador, aparelho sem Wi-Fi), ela nunca resolve e falha depois de ~30 s com `ERR_CURRENT_LOCATION_IS_UNAVAILABLE`.

**Leituras fora de hora:** cada leitura tem um número (`request`). Desligar o botão, sair da tela ou começar outra leitura invalida a anterior, e a resposta dela é ignorada.

Estados (`Status`) e o que a pessoa vê:

| Estado     | Quando                                   | Tela                                                                                          |
| ---------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `idle`     | Botão desligado                          | Só o botão e o link para os Ajustes                                                           |
| `loading`  | Lendo a posição                          | "Buscando a sua localização…"                                                                 |
| `refining` | Pino da última posição, GPS a caminho    | Mapa e "Melhorando a precisão…"                                                               |
| `ready`    | Tem coordenadas                          | Mapa e "Confirme se o ponto no mapa é o do posto. Toque no mapa para ajustar."                |
| `disabled` | Localização do aparelho desligada        | "A localização do aparelho está desligada…" e "Tentar de novo"                                |
| `denied`   | Permissão negada (dá para pedir de novo) | Botão volta a desligado; "Sem permissão de localização, o abastecimento é salvo sem o local." |
| `blocked`  | Negada sem poder pedir de novo           | Botão volta a desligado; "Abrir ajustes do sistema" (`Linking.openSettings`)                  |
| `error`    | Sem posição precisa nem última recente   | "Não foi possível obter a localização agora…" e "Tentar de novo"; dá para salvar sem local    |

Nenhum estado impede de salvar o abastecimento. O texto de apoio no fim leva a **Ajustes › Localização** (`router.push('/settings')`).

**Duplicar** um abastecimento não copia a localização, porque é de outro momento (`duplicateFuelingValues` zera os campos).

## Regras (`src/domain/location.ts`)

- `toCoordinates(latitude, longitude)`: devolve `null` se faltar um valor, se não for número finito, ou se estiver fora de ±90 (latitude) e ±180 (longitude). Arredonda para 6 casas (cerca de 10 cm).
- `locationModes`, `locationModeLabels` e `locationModeHints`: os modos, os rótulos e os textos de Ajustes.
- Testes em `src/domain/__tests__/location.test.ts`.

## Dados

- `fuelings.latitude` e `fuelings.longitude` (`real`, nulos), migração `0008_fueling_location.sql` (veja [database.md](database.md)).
- No formulário, entram no schema zod como `useLocation`, `latitude` e `longitude` (`src/forms/fuelingForm.ts`). `FuelingScreens` repassa `location: toCoordinates(...)` para `createFueling` e `updateFueling`.
- Backup: os campos vão no JSON e, em backups antigos, viram `null` (veja [export-and-backup.md](export-and-backup.md)).

## Mapa (`LocationMap`)

`expo-maps`: `AppleMaps.View` no iOS e `GoogleMaps.View` no Android, com `cameraPosition` em zoom 16, um marcador na posição e altura fixa de 220.

- **Toque num ponto de interesse** (um posto, um restaurante): também move o pino.
  - iOS: `properties.selectionEnabled: false`. Sem isso o Apple Maps abre a ficha do lugar e não move o pino.
  - Android: `onPOIClick` além do `onMapClick`, que o Google Maps não chama nesses toques. O pino vai para as coordenadas do lugar.
- **iOS:** exige iOS 17 ou mais (`ios.deploymentTarget: "17.0"` no `app.json`).
- **Android:** exige a chave do Google Maps (próxima seção).
- **Permissões:** quem declara é o plugin do `expo-location` (texto "em uso" no iOS; `ACCESS_COARSE_LOCATION` e `ACCESS_FINE_LOCATION` no Android). O plugin do `expo-maps` fica sem opções: a `requestLocationPermission` dele serve para o ponto azul da posição no mapa, que o app não usa.
- **Emulador Android:** a posição vem do GPS simulado. Mude-a em Extended controls › Location ou com `adb emu geo fix <longitude> <latitude>` enquanto o app está buscando.
- **Development build:** o Expo Go não traz o `expo-maps`. Depois de mudar o `app.json`, rode `pnpm build:native` (nunca `expo prebuild` puro nem `--clean`, veja o `AGENTS.md`) e gere o app de novo.

## Google Maps no Android

A chave fica em `app.json` › `expo.android.config.googleMaps.apiKey` e vira um `meta-data` (`com.google.android.geo.API_KEY`) no `AndroidManifest.xml`. O mapa só carrega se a restrição da chave, no Google Cloud, bater com o app instalado:

- **API:** Maps SDK for Android, ativada no projeto.
- **Aplicativo:** Android, pacote `com.anthonyoliveira.kustocar` e **um SHA-1 por linha**, um para cada assinatura usada:
  - **desenvolvimento local:** `android/app/debug.keystore` (o `~/.android/debug.keystore` global não é o usado pelo app);
  - **release:** o keystore próprio do app (ele não é assinado pelo EAS);
  - **Play Store:** o certificado da chave de assinatura do app, em Play Console › Integridade do app › Assinatura de apps.

SHA-1 que precisam estar cadastrados:

| Build                                        | SHA-1                                                         | Origem                                                    |
| -------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| Development build local (`expo run:android`) | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` | `android/app/debug.keystore`                              |
| Keystore global do Android Studio (opcional) | `85:B3:39:34:07:54:59:5A:AD:66:0E:BD:DD:C2:3A:60:4E:EB:72:7F` | `~/.android/debug.keystore`                               |
| Release (a cadastrar)                        | SHA-1 do keystore próprio do app                              | `keytool -list -v -keystore <caminho>.jks -alias <alias>` |
| Play Store (a cadastrar)                     | SHA-1 da chave de assinatura do app                           | Play Console › Integridade do app › Assinatura de apps    |

Para conferir o SHA-1 de debug do projeto:

```bash
keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

```bash
cd android && ./gradlew signingReport
```

- **Se a pasta `android/` for recriada** (`expo prebuild --clean`, proibido pelo `AGENTS.md`), o Expo gera outro `debug.keystore` e o SHA-1 de debug muda: cadastre o novo.
- **Keystore de release:** é próprio do app, não do EAS. Guarde-o fora do repositório, com backup do arquivo e das senhas.
- **A chave no `app.json`:** fica versionada e vai dentro do APK de qualquer forma. O que a protege é a restrição por pacote, SHA-1 e API, não o sigilo.

**Falha típica:** mapa em branco e, no `adb logcat`, `Authorization failure` ou `Error requesting API token. StatusCode=INVALID_ARGUMENT`. Quase sempre é SHA-1 ou pacote fora da restrição, ou o Maps SDK for Android desativado. O app instalado pela loja é assinado com outra chave que a de debug, então cadastrar só o SHA-1 de debug não basta para publicar.

**Custo:** acompanhe em Google Cloud › Maps SDK for Android › Métricas e em Faturamento › Relatórios, e defina cota diária e um orçamento com alertas (por exemplo, US$ 1, avisando em 50%, 90% e 100%). As páginas de preço do Google não deixam claro qual SKU o mapa mobile usa ("Dynamic Maps" ou "Maps SDK"); confira no relatório de faturamento depois do uso real.

**Diagnóstico do GPS no Android:** `adb shell dumpsys location`, seção `gps provider`. `ProviderRequest[OFF]` quer dizer que ninguém pediu o GPS (por exemplo, com `Balanced`), e aí o `adb emu geo fix` parece não funcionar.

## Testes

- `src/domain/__tests__/location.test.ts`: modos, valor inicial e validação das coordenadas.
- `src/forms/__tests__/fuelingForm.test.ts`: os campos novos do formulário.
- Em dispositivo (development build): Desativado, Opcional e Sempre; permissão negada, bloqueada e permitida; mover o pino; salvar e reabrir na edição; Recarga; tela larga; tema escuro.
