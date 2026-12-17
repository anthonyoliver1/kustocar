# Lembretes

## Google Maps no Android (chave de API e SHA-1)

O mapa do abastecimento usa `expo-maps` (Google Maps no Android). A chave fica em
`app.json` › `expo.android.config.googleMaps.apiKey` e só funciona se a restrição dela no Google
Cloud bater com o app instalado.

**Restrição da chave** (Google Cloud › APIs e serviços › Credenciais):

- Restrição de API: **Maps SDK for Android** (a API precisa estar ativada no projeto).
- Restrição de app: Android, pacote `com.anthonyoliveira.kustocar` com um SHA-1 por linha.

**SHA-1 que precisam estar cadastrados**

| Build | SHA-1 | Como obter |
|---|---|---|
| Development build local (`expo run:android`) | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` | `android/app/debug.keystore` |
| Keystore global do Android Studio (opcional) | `85:B3:39:34:07:54:59:5A:AD:66:0E:BD:DD:C2:3A:60:4E:EB:72:7F` | `~/.android/debug.keystore` |
| **Release (a cadastrar)** | SHA-1 do keystore próprio do app | `keytool -list -v -keystore <caminho>.jks -alias <alias>` |
| **Play Store (a cadastrar)** | SHA-1 da chave de assinatura do app | Play Console › Integridade do app › Assinatura de apps |

- O development build é assinado com `android/app/debug.keystore` (o do projeto), não com o
  `~/.android/debug.keystore`. Comandos:

  ```bash
  keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
  cd android && ./gradlew signingReport
  ```

- Antes de publicar, cadastre também o SHA-1 do **keystore de release** e o do **Play App Signing**.
  O app instalado pela loja não usa a chave de debug; sem isso o mapa fica em branco.
- Se a pasta `android/` for recriada (`expo prebuild --clean`, proibido pelo `AGENTS.md`), o Expo
  gera outro `debug.keystore` e o SHA-1 de debug muda.
- O app não é assinado pelo EAS: o keystore de release é próprio. Guarde-o **fora do repositório**,
  com backup do arquivo e das senhas.

**Como reconhecer a falha**: mapa em branco e, no `adb logcat`, `Authorization failure` ou
`Error requesting API token. StatusCode=INVALID_ARGUMENT`. Quase sempre é SHA-1 ou pacote que não
bate com a restrição, ou o Maps SDK for Android desativado.

**Custo e uso**

- Acompanhe em Google Cloud › APIs e serviços › Maps SDK for Android › Métricas, e em Faturamento ›
  Relatórios (filtre por SKU).
- Defina cota diária e um orçamento com alertas (por exemplo US$ 1, em 50%, 90% e 100%).
- A lista de preços indica 10.000 cargas grátis por mês no SKU "Dynamic Maps", e o "Maps SDK" como
  ilimitado. As páginas do Google se contradizem sobre qual SKU o mapa mobile usa; confira no
  relatório de faturamento depois do uso real.

## Localização no abastecimento (Android)

- Use `Accuracy.High`, não `Balanced`. No Android, `Balanced` não liga o GPS: usa só Wi-Fi e rede
  celular. No emulador, que não tem localização por rede, ele falha depois de ~30 s com
  `ERR_CURRENT_LOCATION_IS_UNAVAILABLE`, e o `adb emu geo fix` parece não funcionar (sem pedido
  ao GPS, ninguém recebe o ponto). Diagnóstico: `adb shell dumpsys location`, seção
  `gps provider` (`ProviderRequest[OFF]` = GPS desligado).
- No emulador, mude a posição em Extended controls › Location ou com
  `adb emu geo fix <longitude> <latitude>` enquanto o app está buscando.

## Pendente de validação

- Localização e mapa em aparelho Android real, ao ar livre.
- Tocar no mapa para mover o pino, salvar e reabrir na edição, e os modos Desativado e Sempre.
