# Banco de dados

Os dados ficam num banco **SQLite local** (`kustocar.db`), aberto com `expo-sqlite` e acessado com o **Drizzle ORM**. Não há servidor.

| Arquivo                    | Conteúdo                                                        |
| -------------------------- | --------------------------------------------------------------- |
| `src/db/schema.ts`         | Tabelas, enums e tipos (`Vehicle`, `Expense`, `Reminder`…)      |
| `src/db/client.ts`         | Abre o banco e exporta `db`                                     |
| `src/db/repositories/*.ts` | Consultas e gravações por assunto                               |
| `src/db/seed.ts`           | Dados de exemplo, só em desenvolvimento                         |
| `drizzle/*.sql`            | Migrações geradas pelo `drizzle-kit`                            |
| `drizzle/migrations.js`    | Junta as migrações para o `useMigrations`                       |
| `drizzle.config.ts`        | Configuração do `drizzle-kit` (dialeto `sqlite`, driver `expo`) |

## Cliente

```ts
const sqlite = openDatabaseSync('kustocar.db', { enableChangeListener: true });
sqlite.execSync('PRAGMA foreign_keys = ON;');
export const db = drizzle(sqlite, { schema });
```

- **`enableChangeListener`:** faz o `useLiveQuery` atualizar as telas quando uma tabela muda.
- **`foreign_keys = ON`:** liga as chaves estrangeiras. Sem isso, as exclusões em cascata não funcionam.
- **API síncrona:** todas as chamadas (`.all()`, `.get()`, `.run()`, `db.transaction`) são síncronas.

## Convenções de dados

- **Dinheiro:** inteiro em centavos (`amount_cents`, `discount_cents`).
- **Preço por unidade:** milésimos de real (`price_per_unit_milli`): R$ 6,299 → `6299`.
- **Datas:** texto local. `'yyyy-MM-dd'` para dia (vencimentos, fim da apólice) e `"yyyy-MM-dd'T'HH:mm"` para dia e hora (despesas). `created_at` usa o `CURRENT_TIMESTAMP` do SQLite.
- **Enums:** texto validado pelo Drizzle (`text('x', { enum: [...] })`). As listas ficam exportadas no schema (`vehicleTypes`, `powertrains`, `expenseCategories`…) e são reaproveitadas nos formulários (`z.enum`).
- **Booleanos:** `integer` com `mode: 'boolean'`.
- **Listas:** `fuels_accepted` guarda JSON (`mode: 'json'`, tipado como `FuelType[]`).

## Diagrama

```mermaid
erDiagram
    vehicles ||--o{ expenses : "cascade"
    vehicles ||--o{ reminders : "cascade"
    expenses ||--o{ expense_items : "cascade"
    expenses ||--o| fuelings : "cascade (1:1)"
    fuelings ||--o{ fueling_lines : "cascade"
    expenses |o--o{ reminders : "set null"
```

## Tabelas

### `vehicles`

| Coluna                           | Tipo                          | Observação                                                                |
| -------------------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `id`                             | integer PK autoincrement      |                                                                           |
| `type`                           | text enum                     | `carro`, `moto`, `utilitario`                                             |
| `brand`, `model`                 | text                          | obrigatórios                                                              |
| `year_manufacture`, `year_model` | integer                       | o ano do modelo é o de fabricação ou o seguinte (validação do formulário) |
| `plate`                          | text                          | ABC1234 ou ABC1D23 (validação do formulário)                              |
| `nickname`                       | text?                         | apelido; se vazio, o nome mostrado é marca e modelo                       |
| `photo_uri`                      | text?                         | arquivo na pasta `images` do app                                          |
| `powertrain`                     | text enum, padrão `combustao` | `combustao`, `hibrido`, `hibrido_plugin`, `eletrico`                      |
| `fuels_accepted`                 | text JSON                     | combustíveis aceitos; vazio no elétrico                                   |
| `tank_capacity_l`                | real                          | 0 no elétrico                                                             |
| `battery_capacity_kwh`           | real?                         | obrigatória no elétrico, opcional no plug-in, `null` nos demais           |
| `odometer_km`                    | integer                       | só aumenta (veja abaixo)                                                  |
| `renavam`                        | text?                         | 11 dígitos (validação do formulário)                                      |
| `ipva_payment`                   | text enum                     | `cota_unica`, `parcelado`                                                 |
| `insurer`, `policy_end_date`     | text?                         | seguradora e fim da apólice                                               |
| `reminders_enabled`              | integer boolean               | desligado, o veículo não gera avisos                                      |
| `created_at`                     | text                          | `CURRENT_TIMESTAMP`                                                       |

### `expenses`

Toda despesa pertence a um veículo. Abastecimentos e recargas também são despesas, das categorias `combustivel` e `recarga`, com uma linha em `fuelings`.

| Coluna                       | Tipo                        | Observação                                                                                                                                   |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                         | integer PK                  |                                                                                                                                              |
| `vehicle_id`                 | integer FK → `vehicles.id`  | `ON DELETE CASCADE`                                                                                                                          |
| `category`                   | text enum                   | `combustivel`, `recarga`, `manutencao`, `seguro`, `ipva`, `licenciamento`, `multa`, `estacionamento`, `pedagio`, `lavagem`, `outros`         |
| `description`                | text                        |                                                                                                                                              |
| `amount_cents`               | integer                     | total pago (no abastecimento, já com o desconto)                                                                                             |
| `date`                       | text                        | `"yyyy-MM-dd'T'HH:mm"`                                                                                                                       |
| `odometer_km`                | integer?                    | obrigatório no abastecimento e na recarga                                                                                                    |
| `place`                      | text?                       |                                                                                                                                              |
| `payment_method`             | text enum?                  | `pix`, `credito`, `debito`, `dinheiro`, `app_posto`                                                                                          |
| `notes`                      | text?                       |                                                                                                                                              |
| `receipt_uri`                | text?                       | comprovante na pasta `images`                                                                                                                |
| `recurrence`                 | text enum?                  | despesa recorrente: `mensal`, `trimestral` ou `anual`; `null` se não repete (veja [business-rules.md](business-rules.md#despesa-recorrente)) |
| `recurrence_generated_until` | text?                       | marcador: data da última repetição já lançada; só a original recorrente usa                                                                  |
| `recurring_from_id`          | integer? FK → `expenses.id` | nas cópias geradas, a original; `ON DELETE SET NULL`                                                                                         |
| `created_at`                 | text                        |                                                                                                                                              |

### `expense_items`

Itens de uma despesa (descrição e valor), com `expense_id` em cascata. São opcionais. Com ao menos um item, o `amount_cents` da despesa é a soma deles; o formulário calcula e grava esse total (veja [business-rules.md](business-rules.md#itens-da-despesa)).

### `fuelings`

Um por despesa de combustível ou recarga (`expense_id` é `UNIQUE`, em cascata).

| Coluna           | Tipo              | Observação                                                                         |
| ---------------- | ----------------- | ---------------------------------------------------------------------------------- |
| `full_tank`      | integer boolean   | tanque cheio (ou carga completa); fecha um ciclo de consumo                        |
| `discount_cents` | integer, padrão 0 | desconto ou cashback                                                               |
| `latitude`       | real?             | onde abasteceu, em graus; `null` sem localização (veja [location.md](location.md)) |
| `longitude`      | real?             | idem                                                                               |

### `fueling_lines`

Uma linha por combustível do abastecimento (mistura), em cascata a partir de `fuelings`.

| Coluna                 | Tipo      | Observação                                                                                                |
| ---------------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| `fuel_type`            | text enum | `gasolina_comum`, `gasolina_aditivada`, `etanol`, `etanol_aditivado`, `diesel_s10`, `gnv`, `eletricidade` |
| `quantity`             | real      | litros, m³ (GNV) ou kWh (eletricidade)                                                                    |
| `price_per_unit_milli` | integer   | preço por unidade em milésimos de real                                                                    |

### `reminders`

Vencimentos: IPVA, licenciamento, seguro, revisão e outros.

| Coluna            | Tipo                         | Observação                                                                                             |
| ----------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `vehicle_id`      | integer FK                   | `ON DELETE CASCADE`                                                                                    |
| `kind`            | text enum                    | `ipva`, `licenciamento`, `seguro`, `revisao`, `outro`                                                  |
| `title`           | text                         | ex.: "IPVA 2027 · parcela 1/3" (o sufixo agrupa as parcelas)                                           |
| `due_date`        | text?                        | `'yyyy-MM-dd'`                                                                                         |
| `due_odometer_km` | integer?                     | vencimento por km (o que vier primeiro)                                                                |
| `amount_cents`    | integer?                     | valor previsto                                                                                         |
| `installments`    | integer?                     | total de parcelas (IPVA parcelado: 3)                                                                  |
| `status`          | text enum, padrão `pendente` | `pendente`, `pago`, `adiado`                                                                           |
| `paid_at`         | text?                        | dia em que foi marcado como pago (`'yyyy-MM-dd'`); `null` nos em aberto e nos pagos antes desta coluna |
| `expense_id`      | integer? FK → `expenses.id`  | despesa que criou o lembrete ("Lembrar da próxima"); `ON DELETE SET NULL`                              |
| `notification_id` | text?                        | chave dos avisos agendados (`reminder-<id>`)                                                           |

## Integridade

- **Remover veículo:** apaga em cascata as despesas (com itens, abastecimentos e linhas) e os vencimentos. Depois, a tela reagenda os avisos.
- **Remover despesa:** apaga itens, abastecimento e linhas. O lembrete ligado continua, só perde o vínculo (`set null`).
- **Odômetro do veículo:** só avança. `raiseVehicleOdometer` atualiza com `WHERE odometer_km < novo`, então uma despesa antiga com odômetro menor não volta o valor. A exceção é a correção: se a edição de uma despesa ou abastecimento baixa o odômetro que tinha subido o veículo, `lowerVehicleOdometerAfterEdit` devolve o veículo ao maior odômetro registrado. Na edição do veículo, o formulário não aceita valor abaixo do maior odômetro registrado nas despesas (`maxRecordedOdometer`).
- **Imagens:** os arquivos ficam fora do banco, na pasta `images`. `cleanUnusedImages()` (`src/files/images.ts`) apaga os que nenhuma linha usa mais (veja [export-and-backup.md](export-and-backup.md#imagens-fotos-e-comprovantes)).

## Repositórios

As funções que **leem** devolvem a consulta Drizzle sem executar. A tela decide entre `useLiveQuery(consulta)` (reativo) e `.all()`/`.get()` (uma vez). As funções que **gravam** executam na hora e usam `db.transaction` quando mexem em mais de uma tabela.

### `vehicles.ts`

| Função                                | O que faz                                                                                                 |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `vehiclesQuery()`, `vehicleQuery(id)` | Lista e busca                                                                                             |
| `createVehicle(data, drafts)`         | Cria o veículo e os lembretes automáticos (IPVA, licenciamento, seguro) numa transação                    |
| `updateVehicle(id, data, changes)`    | Atualiza o veículo e aplica as mudanças de vencimento da edição (`vehicleReminderChanges`) numa transação |
| `maxRecordedOdometer(vehicleId)`      | Maior odômetro registrado nas despesas                                                                    |
| `deleteVehicle(id)`                   | Remove (o resto sai em cascata)                                                                           |

### `expenses.ts`

| Função                                                                                               | O que faz                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `expensesQuery(vehicleId)`, `allExpensesQuery()`, `expenseQuery(id)`, `expenseItemsQuery(expenseId)` | Consultas                                                                                                                                                                                                                                                      |
| `createExpense(data, items, nextReminder)`                                                           | Despesa, itens e o lembrete "Lembrar da próxima" numa transação                                                                                                                                                                                                |
| `updateExpense(id, data, items, nextReminder)`                                                       | Atualiza, troca os itens e pode criar o lembrete. Se o odômetro baixou, corrige o do veículo (`lowerVehicleOdometerAfterEdit`). Ao ligar a recorrência numa despesa que não era recorrente, grava o marcador em "agora": só valem as repetições dali em diante |
| `generateRecurringExpenses(now)`                                                                     | Cria, numa transação, as repetições vencidas das despesas recorrentes (veja [business-rules.md](business-rules.md#despesa-recorrente)). Devolve quantas criou. Roda ao abrir o app, depois das migrações                                                       |
| `expenseReminderQuery(expenseId)`                                                                    | Lembrete criado por essa despesa                                                                                                                                                                                                                               |
| `deleteExpense(id)`                                                                                  | Remove                                                                                                                                                                                                                                                         |
| `insertExpense(tx, data, items)`                                                                     | Usada dentro de transações (também pelo abastecimento). Sobe o odômetro do veículo                                                                                                                                                                             |
| `raiseVehicleOdometer(tx, vehicleId, km)`                                                            | Sobe o odômetro só se o novo valor for maior                                                                                                                                                                                                                   |
| `expenseOdometer(tx, expenseId)`                                                                     | Odômetro gravado na despesa, lido antes da edição; `null` se ela não tem ou não existe                                                                                                                                                                         |
| `lowerVehicleOdometerAfterEdit(tx, vehicleId, previousKm)`                                           | Na edição: se o veículo estava no odômetro antigo da despesa e o maior registrado agora é menor, volta para ele                                                                                                                                                |
| `odometerBefore(vehicleId, date, excludeId)`                                                         | Maior odômetro das outras despesas anteriores à data; é o "último registro" da edição                                                                                                                                                                          |

### `fuelings.ts`

| Função                                                                           | O que faz                                                                                                      |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `fuelingByExpenseQuery`, `fuelingLinesQuery`                                     | Abastecimento de uma despesa e suas linhas                                                                     |
| `fuelingHistoryQuery()`                                                          | Abastecimentos e recargas de todos os veículos com os dados da despesa, em ordem cronológica (base do consumo) |
| `fuelingHistoryLinesQuery()`                                                     | Todas as linhas                                                                                                |
| `createFueling({ expense, category, fullTank, discountCents, location, lines })` | Despesa, abastecimento (com a localização, se houver) e linhas numa transação; devolve o id da despesa         |
| `updateFueling(expenseId, …)`                                                    | Atualiza e troca as linhas numa transação                                                                      |
| `fuelPriceHistoryQuery(vehicleId)`                                               | Linhas de combustível do veículo com a data e o local da despesa; base do histórico de preço dos Relatórios    |

### `reminders.ts`

| Função                                                                      | O que faz                                                                                                                 |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `remindersQuery()`, `reminderQuery(id)`, `vehicleRemindersQuery(vehicleId)` | Consultas ordenadas por data                                                                                              |
| `createReminder`, `updateReminder`                                          | Gravação simples                                                                                                          |
| `markReminderPaid(id, paidAt)`                                              | Status `pago` no dia `paidAt` (`yyyy-MM-dd`) e sem chave de aviso. Vai para "Pagos recentemente"                          |
| `reopenReminder(id, status)`                                                | "Desfazer" e "Reabrir": volta para `pendente` (padrão) ou `adiado`, sem o dia do pagamento, com a mesma data e o mesmo km |
| `postponeReminder(id, dueDate)`                                             | Nova data; o km continua valendo                                                                                          |
| `notificationRemindersQuery()`                                              | Lembretes com o nome do veículo e `remindersEnabled`, para os avisos por data                                             |
| `kmRemindersQuery(vehicleId)`                                               | Lembretes do veículo com o nome, o odômetro e `remindersEnabled`, para os avisos por km                                   |
| `setNotificationKeys(keys)`                                                 | Limpa e grava `notification_id` numa transação                                                                            |

### `images.ts`

| Função                  | O que faz                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `referencedImageUris()` | URIs de todas as fotos de veículo e comprovantes de despesa gravados, para a limpeza de imagens |

### `backup.ts`

| Função                   | O que faz                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `backupData(vehicleIds)` | Todas as linhas ligadas aos veículos escolhidos                                                                                                        |
| `replaceAllData(data)`   | Apaga todos os veículos (o resto vai em cascata) e grava o backup com os mesmos ids, em lotes de 500 linhas, numa transação. Se algo falhar, nada muda |

## Migrações

As migrações são geradas a partir do schema e aplicadas na abertura do app por `useMigrations(db, migrations)` em `src/app/_layout.tsx`. O `metro.config.js` aceita `.sql` e o `babel.config.js` usa `inline-import` para importar os arquivos como texto.

| Arquivo                              | Mudança                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------- |
| `0000_init.sql`                      | Tabelas iniciais                                                            |
| `0001_vehicle_photo.sql`             | `vehicles.photo_uri`                                                        |
| `0002_reminder_expense.sql`          | `reminders.expense_id` (`ON DELETE SET NULL`)                               |
| `0003_price_milli.sql`               | `price_per_unit_cents` → `price_per_unit_milli` (valores × 10)              |
| `0004_powertrain.sql`                | `vehicles.powertrain` (padrão `combustao`) e `battery_capacity_kwh`         |
| `0005_reminder_paid_at.sql`          | `reminders.paid_at`                                                         |
| `0006_expense_recurrence.sql`        | `expenses.recurrence` e `expenses.recurring_from_id` (`ON DELETE SET NULL`) |
| `0007_expense_recurrence_cursor.sql` | `expenses.recurrence_generated_until` (marcador de data)                    |
| `0008_fueling_location.sql`          | `fuelings.latitude` e `fuelings.longitude`                                  |

### Como mudar o schema

1. Altere `src/db/schema.ts`.
2. Rode `pnpm db:generate`. O `drizzle-kit` cria o `.sql`, o snapshot em `drizzle/meta` e atualiza o `_journal.json`.
3. Confira se `drizzle/migrations.js` importa o novo arquivo. O `drizzle-kit` com `driver: 'expo'` gera esse arquivo.
4. **Confira o `.sql` de toda chave estrangeira nova:** o `ON DELETE` do schema precisa estar no `REFERENCES` (como em `0002` e `0006`). Sem ele o SQLite usa `NO ACTION` e, com `PRAGMA foreign_keys = ON`, excluir a linha referenciada falha. O snapshot pode estar certo e o SQL não: o banco do aparelho só recebe o SQL.
5. Se a mudança converte dados (como na `0003`), escreva o `UPDATE` no `.sql` gerado, com um comentário explicando.
6. Atualize o backup (`src/domain/backup.ts`) se a nova coluna precisar ir para o arquivo, e os testes.

## Dados de exemplo

`seedIfEmpty()` (`src/db/seed.ts`) cria veículos, despesas, abastecimentos e lembretes **só em desenvolvimento** (`if (__DEV__)` no layout raiz) e **só com o banco vazio**. Numa build de produção não roda. O banco também não vai junto com o app: cada aparelho começa vazio.

## Banco em desenvolvimento

O `useLiveQuery` só percebe mudanças feitas pelo próprio app. Se você editar o banco por fora (por exemplo, com `sqlite3` no arquivo do simulador), reabra o app para ver a mudança.
