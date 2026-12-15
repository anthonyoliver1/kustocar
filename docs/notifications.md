# Notificações

O app usa só **notificações locais** (`expo-notifications`), criadas no próprio aparelho para avisar dos vencimentos: as por data são agendadas, e as por km saem na hora. Não há notificações remotas: o plugin está com `enableRemoteNotifications: false` no `app.json`.

| Arquivo                                      | Papel                                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/notificationPlan.ts`             | Regra pura: quais avisos agendar, com data, título e texto (testada em `notificationPlan.test.ts`)                           |
| `src/domain/kmNotices.ts`                    | Regra pura: quais avisos por km enviar depois de salvar (testada em `kmNotices.test.ts`)                                     |
| `src/notifications/reminderNotifications.ts` | Envio dos avisos por km (`saveWithKmNotices`) e agendamento por data: canal, permissão, cancelar e agendar, gravar as chaves |
| `src/db/repositories/reminders.ts`           | `notificationRemindersQuery()`, `kmRemindersQuery()` e `setNotificationKeys()`                                               |
| `src/store/useSettingsStore.ts`              | `notificationTime` (padrão `'09:00'`)                                                                                        |

## Avisos por data

Cada vencimento com data gera **dois avisos**: **7 dias** e **1 dia** antes da data (`NOTIFY_DAYS_BEFORE = [7, 1]`), no horário escolhido em Ajustes › Avisos.

**Entram no plano** (`notificationPlan`) os lembretes que:

- não estão pagos (status `pendente` ou `adiado`);
- têm data (os por km têm avisos próprios, veja [Avisos por km](#avisos-por-km));
- são de um veículo com lembretes ligados (`reminders_enabled`);
- caem no futuro (avisos com horário já passado ficam de fora).

**Texto:**

- título: "<título do lembrete> · <nome do veículo>", ex.: "IPVA 2027 · parcela 1/3 · Polo";
- corpo: "Vence em 7 dias, 06/12/2026." ou "Vence amanhã, 06/12/2026.".

**Limite:** o iOS guarda no máximo **64** notificações locais agendadas. O plano ordena os avisos por data e fica com os 64 mais próximos (`MAX_SCHEDULED`).

## Avisos por km

O app não acompanha a quilometragem sozinho. Os avisos saem **na hora em que um odômetro é salvo**, sem depender do horário de Ajustes:

| Aviso           | Quando                                      | Texto                                                                       |
| --------------- | ------------------------------------------- | --------------------------------------------------------------------------- |
| Perto do limite | faltam 500 km ou menos (`NOTIFY_KM_BEFORE`) | "Faltam 400 km para o limite de 45.000 km."                                 |
| No limite       | o odômetro atinge ou passa do limite        | "Chegou ao limite de 45.000 km." ou "Passou 120 km do limite de 45.000 km." |

`saveWithKmNotices(vehicleId, save)` lê os lembretes do veículo, salva, lê de novo e envia o que `kmNotices` indicar.

- **Sem repetir:** só avisa quando o odômetro **cruza** um dos pontos, comparando antes e depois de salvar. Nada é gravado para isso. Se o registro passa pelos dois pontos, só sai o aviso do limite.
- **Lembrete novo:** criado no mesmo salvamento, não avisa. Se já nasce a 500 km ou menos, só avisa no limite.
- **Ficam de fora:** lembretes pagos e veículos com lembretes desligados. Os adiados continuam valendo.
- **Correção:** baixar o odômetro não avisa. Se ele cruzar o ponto de novo, avisa outra vez.
- **Sem permissão ou com erro no envio:** o aviso não é reenviado. O item ainda passa para Atrasados ao atingir o limite.
- **Envio:** gatilho `{ channelId }`, que sai na hora, na mesma fila da sincronização. O identificador é `reminder-<id>-km-near` ou `reminder-<id>-km-due`.

Use `saveWithKmNotices` em tudo que pode mudar o odômetro. Hoje: criar e editar despesa, abastecimento e recarga, e editar veículo. Restaurar um backup não gera avisos por km.

## Como agenda

`syncReminderNotifications()` faz uma sincronização completa:

1. Lê todos os lembretes com os dados do veículo (`notificationRemindersQuery`).
2. Monta o plano com o horário de Ajustes e a hora atual.
3. **Cancela todos** os avisos agendados (`cancelAllScheduledNotificationsAsync`). Como só os avisos por data são agendados, recomeçar do zero mantém tudo em dia sem precisar comparar.
4. Se houver aviso no plano e a permissão for concedida, agenda cada um:
   - gatilho `DATE`;
   - canal `vencimentos`;
   - identificador `reminder-<id>-7d` ou `reminder-<id>-1d`;
   - `data: { reminderId }`.
5. Grava `reminders.notification_id = 'reminder-<id>'` nos lembretes com aviso e limpa nos demais (`setNotificationKeys`).

As chamadas entram numa **fila** (uma promessa encadeada). Se duas mudanças seguidas pedirem sincronização, a segunda espera a primeira terminar. Um erro vira `console.warn` e não interrompe o app.

### Quando chamar

Chame `syncReminderNotifications()` depois de qualquer mudança que afete vencimentos:

| Onde                               | Motivo                                                                |
| ---------------------------------- | --------------------------------------------------------------------- |
| `src/app/_layout.tsx`              | Ao abrir o app (o dia mudou, avisos podem ter passado)                |
| `vehicle/new`, `vehicle/edit/[id]` | Lembretes criados ou datas alteradas; lembretes ligados ou desligados |
| `(tabs)/vehicles`                  | Remoção de veículo (os lembretes saem em cascata)                     |
| `expense/new`, `expense/edit/[id]` | "Lembrar da próxima" criou um lembrete                                |
| `(tabs)/due-dates`                 | Marcar como pago, desfazer e reabrir                                  |
| `reminder/postpone/[id]`           | Adiar                                                                 |
| `settings`                         | Novo horário dos avisos                                               |
| `src/export/dataTransfer.ts`       | Depois de restaurar um backup                                         |

A chamada é assíncrona e não precisa ser aguardada na tela: `void syncReminderNotifications()`.

## Permissão

`ensurePermission()` só roda quando **há aviso para agendar ou enviar**. Assim o pedido de permissão não aparece para quem ainda não tem avisos.

- **Android:** cria o canal `vencimentos` ("Vencimentos", importância padrão) **antes** de pedir. No Android 13+ o pedido só aparece depois que existe um canal.
- **Se já concedida, ou se não dá mais para perguntar** (`canAskAgain` falso): usa a resposta atual sem perguntar.
- **Caso contrário:** chama `requestPermissionsAsync()`.

Sem permissão, nada é agendado nem enviado, e as chaves são limpas na sincronização.

## Com o app aberto

`setNotificationHandler` mostra o aviso mesmo com o app em primeiro plano: banner, lista e som, sem número no ícone.

## Toque no aviso

Tocar no aviso abre a aba **Vencimentos filtrada no veículo do lembrete**, onde dá para marcar como pago ou adiar.

- **Onde:** `useReminderNotificationTaps(ready)` (`src/notifications/reminderNotifications.ts`), chamado no layout raiz com `ready` verdadeiro quando fontes e banco estão prontos.
- **Toques:** o hook segue o exemplo do Expo Router na doc do `expo-notifications`:
  - ao montar, lê `getLastNotificationResponse()`, o toque que abriu o app;
  - depois ouve os toques seguintes com `addNotificationResponseReceivedListener`;
  - depois de tratar um toque, chama `clearLastNotificationResponse()` para não repetir.
- **Navegação:**
  - Só o toque no aviso conta (`actionIdentifier === DEFAULT_ACTION_IDENTIFIER`).
  - O `reminderId` do `data` busca o lembrete. Se ele ainda existe, a navegação vai para `/due-dates?vehicleId=<id>&openedAt=<agora>`; se foi apagado, abre Vencimentos sem filtro.
  - `openedAt` muda a cada toque, para a tela refazer o filtro mesmo quando o veículo é o mesmo do toque anterior.
- **Vencimentos:** lê os parâmetros com `useLocalSearchParams`. Um veículo que não existe mais não filtra.

## O que não existe hoje

- Avisos por km sem registrar o odômetro: o app não mede a quilometragem.

## Testar

- **Regras e envio:** `pnpm exec jest notificationPlan kmNotices reminderNotifications`.
- **Por km, no aparelho:** com um lembrete por km em aberto, salve um odômetro que cruze os 500 km antes do limite. Depois, salve outro que atinja o limite. Use um veículo de teste, porque o odômetro sobe.
- **Por data, no aparelho:** crie um vencimento com data daqui a exatamente 7 dias e, em Ajustes › Avisos, escolha um horário alguns minutos à frente. O aviso de 7 dias chega nesse horário.
