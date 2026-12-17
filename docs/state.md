# Gerenciamento de estado

O app não tem um store central com todos os dados. Cada tipo de estado fica no lugar mais simples que resolve:

| Estado                                                                          | Onde fica                 | Ferramenta                             |
| ------------------------------------------------------------------------------- | ------------------------- | -------------------------------------- |
| Dados (veículos, despesas, abastecimentos, vencimentos)                         | SQLite                    | Drizzle + `useLiveQuery`               |
| Preferências (tema, horário dos avisos, boas-vindas vistas)                     | kv-store do `expo-sqlite` | zustand `persist` (`useSettingsStore`) |
| Veículo ativo                                                                   | kv-store                  | zustand `persist` (`useVehicleStore`)  |
| Formulários                                                                     | memória da tela           | `react-hook-form` + `zod`              |
| Estado da tela (filtros, período, veículo do relatório, página das boas-vindas) | memória do componente     | `useState`                             |
| Valores derivados (consumo, relatório, vencimentos agrupados)                   | calculados a cada render  | funções puras de `src/domain`          |

O banco é a única fonte dos dados. Nada de copiar listas do banco para um store: as telas consultam e o `useLiveQuery` as mantém em dia.

## Dados do banco: `useLiveQuery`

```tsx
const { data: expenses } = useLiveQuery(expensesQuery(vehicle?.id ?? -1), [vehicle?.id]);
const report = buildReport(expenses, today, months);
```

- Os repositórios devolvem a consulta sem executar (veja [database.md](database.md#repositórios)).
- O segundo argumento são as dependências. Quando um parâmetro da consulta muda (por exemplo, o veículo), a consulta é refeita.
- Sem valor para o parâmetro, use um id que não existe (`-1`) para a consulta voltar vazia. Assim o hook não fica condicional.
- A atualização depende do `enableChangeListener` do cliente. Ela percebe só as gravações feitas pelo app, não edições externas no arquivo do banco.
- Leituras pontuais, sem reatividade, usam `.all()` ou `.get()` direto. Por exemplo: carregar a despesa para editar, ou `maxRecordedOdometer`.

## Stores zustand (`src/store`)

### Persistência (`storage.ts`)

```ts
export const kvStorage = createJSONStorage(() => ({
  getItem: (key) => Storage.getItemSync(key),
  setItem: (key, value) => Storage.setItemSync(key, value),
  removeItem: (key) => Storage.removeItemSync(key),
}));
```

O `persist` usa a API **síncrona** do `expo-sqlite/kv-store`, então o estado salvo já está disponível no primeiro render. É isso que evita o app abrir no tema errado e trocar em seguida. Nos testes, `jest.setup.ts` troca o kv-store por um `Map` em memória.

### `useSettingsStore` (chave `settings`)

| Campo              | Padrão    | Uso                                                                                                                            |
| ------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `themeMode`        | `'auto'`  | `'auto'`, `'light'` ou `'dark'`; lido por `useTheme()` e aplicado na UI nativa pelo layout raiz                                |
| `notificationTime` | `'09:00'` | Horário (`"HH:mm"`) dos avisos de vencimento                                                                                   |
| `welcomeSeen`      | `false`   | Boas-vindas já vistas ou puladas; não abrem mais sozinhas                                                                      |
| `locationMode`     | `'off'`   | `'off'`, `'optional'` ou `'always'`: como o botão "Usar localização" do abastecimento começa (veja [location.md](location.md)) |
| `lastUseLocation`  | `false`   | Última escolha do botão; vale no modo Opcional                                                                                 |

Cada campo tem o seu setter: `setThemeMode`, `setNotificationTime`, `setWelcomeSeen`, `setLocationMode`, `setLastUseLocation`.

### `useVehicleStore` (chave `vehicle`)

| Campo             | Padrão | Uso                                 |
| ----------------- | ------ | ----------------------------------- |
| `activeVehicleId` | `null` | Veículo dos lançamentos e do Início |

Quem troca o veículo ativo:

- a folha "Trocar veículo" do Início;
- o toque num card da aba Veículos;
- a remoção de um veículo, que passa para o próximo da lista com `nextActiveAfterRemoval`;
- a restauração de um backup, que escolhe o primeiro veículo.

### `useActiveVehicle()` (`src/hooks/useActiveVehicle.ts`)

```ts
const { vehicles, activeVehicle } = useActiveVehicle();
```

Junta a lista de veículos (`useLiveQuery`) com o id do store. Se o id não existe mais, ou não há id, o ativo é o primeiro da lista. Sem veículos, `activeVehicle` é `null`. Use este hook em vez de ler o store direto: assim um id antigo nunca chega à tela.

### Boas práticas com zustand

- Leia um campo por vez com seletor: `useSettingsStore((state) => state.themeMode)`. Assim o componente só volta a renderizar quando aquele campo muda.
- Fora de componentes (sincronização de avisos, restauração), use `useSettingsStore.getState()` ou `useVehicleStore.getState()`.
- Para uma preferência nova, crie o campo e o setter no store certo. Não guarde no store dados que já estão no banco.

## Formulários

Os formulários usam **react-hook-form** com **zod** (`zodResolver`). Os schemas ficam em `src/forms/`:

| Arquivo          | Formulário                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `vehicleForm.ts` | Veículo: placa, anos, RENAVAM, motorização, tanque e bateria                                  |
| `expenseForm.ts` | Despesa                                                                                       |
| `fuelingForm.ts` | Abastecimento e recarga: modo litros ou valor, uma ou duas linhas, desconto                   |
| `fields.ts`      | Peças comuns: `optionalText`, `optionalInteger`, `requiredInteger`, `requiredPositiveDecimal` |

**Entrada e saída.** Cada schema tem tipos diferentes para o que a pessoa digita (`z.input`, quase sempre texto) e para o que é gravado (`z.output`, com números, centavos e `null`). O `useForm` recebe os dois:

```tsx
const { control, handleSubmit } = useForm<ExpenseFormInput, unknown, ExpenseFormOutput>({
  resolver: zodResolver(expenseFormSchema),
  defaultValues,
});
```

**Conversão do que se digita.** As conversões usam as funções de `src/domain/input.ts`:

| Função           | Entrada    | Saída   |
| ---------------- | ---------- | ------- |
| `digitsToNumber` | `"48.102"` | `48102` |
| `parseDecimal`   | `"47,5"`   | `47.5`  |
| `parseCents`     | `"163,54"` | `16354` |
| `parseMilli`     | `"6,299"`  | `6299`  |

`maskMoney` (`src/domain/input.ts`) formata o preço durante a digitação: `"599"` vira `"5,99"`. `maskKm` faz o mesmo com o odômetro: `"48320"` vira `"48.320"`. O `FormPriceField` e o `FormKmField` já as usam, sobre o `DigitsField` (veja [components.md](components.md)). Para preencher esses campos com um valor salvo, use `formatInputMoney`, que sempre inclui os centavos, e `formatInputKm` (`src/domain/format.ts`). Sem os centavos, apagar um dígito de `"120"` daria `"0,12"`.

**Valores iniciais.**

- `emptyExpenseForm(vehicleId)` e `emptyVehicleForm` para criar.
- `duplicateExpenseValues` e `duplicateFuelingValues` para duplicar.
- `vehicleToFormValues`, `expenseToFormValues` e `fuelingToFormValues` para editar.

**Validação condicional.** As regras que dependem de outros campos ficam em `superRefine`: tanque e combustível obrigatórios só para quem abastece, bateria obrigatória no elétrico, preço e quantidade por linha. No `vehicleForm`, o `superRefine` usa `{ when }` para rodar mesmo com erro em outros campos. Assim todos os erros aparecem juntos.

**Regras com dados do banco** ficam no submit do componente, não no schema. Por exemplo, o odômetro não pode ser menor que o último registro (`checkOdometer`) e um salto acima de 2.000 km pede confirmação (`confirmOdometerJump`). O erro vai para o campo com `setError`.

**O formulário não grava.** Ele chama `onSave(valores)`, e a tela grava pelo repositório, reagenda os avisos se for o caso e fecha o modal.

```tsx
const save = ({ ipvaDueDate, licensingDueDate, ...vehicle }: VehicleFormOutput) => {
  const drafts = vehicle.remindersEnabled ? vehicleReminders({ ... }) : [];
  createVehicle(vehicle, drafts);
  void syncReminderNotifications();
  router.back();
};
```

## Estado da tela

Fica em `useState` e some ao sair da tela:

- **Despesas:** o filtro (`ExpenseFilter`: veículo, categoria e busca).
- **Relatórios:** o período (3, 6 ou 12 meses) e o veículo escolhido nos chips. Trocar o veículo do relatório não muda o veículo ativo.
- **Boas-vindas:** a página atual.
- **Ajustes:** os veículos desmarcados para exportar e o indicador de "ocupado".

## Valores derivados

Os números da tela são calculados no render, a partir dos dados do banco, por funções puras de `src/domain`: `buildReport`, `vehicleConsumption`, `dueItems`, `upcomingReminders`, `totalsByGroup`, `fuelingPreview`… Não ficam guardados em lugar nenhum. Use `useMemo` só quando o cálculo for caro ou quando a identidade do valor importar (por exemplo, `today` fixo durante a tela).
