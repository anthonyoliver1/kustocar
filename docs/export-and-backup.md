# Exportação, backup e arquivos

Como tudo fica no aparelho, o app oferece três saídas e uma entrada de dados:

| Saída ou entrada | Onde fica na interface                         | Formato                              |
| ---------------- | ---------------------------------------------- | ------------------------------------ |
| Planilha         | Ajustes › Seus dados › Exportar planilha (CSV) | `.csv` para Excel e Numbers em pt-BR |
| Backup completo  | Ajustes › Seus dados › Backup completo (JSON)  | `.json` com dados e imagens          |
| Restauração      | Ajustes › Seus dados › Restaurar backup        | lê o `.json` do backup               |
| Relatório        | Relatórios › botão de compartilhar             | `.pdf` do que está na tela           |

| Arquivo                         | Papel                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| `src/export/dataTransfer.ts`    | CSV, backup, escolha do arquivo e restauração (efeitos: arquivos, compartilhamento) |
| `src/export/reportPdf.ts`       | Gera e compartilha o PDF do relatório                                               |
| `src/domain/csv.ts`             | Monta o CSV (puro, testado)                                                         |
| `src/domain/backup.ts`          | Formato do backup, validação e preparo da restauração (puro, testado)               |
| `src/domain/reportHtml.ts`      | HTML do relatório, período por extenso e nome do arquivo (puro, testado)            |
| `src/db/repositories/backup.ts` | Lê os dados dos veículos escolhidos e substitui tudo numa transação                 |

## Escolha dos veículos

Em Ajustes › Seus dados, a pessoa marca de quais veículos exportar. Todos começam marcados: a tela guarda os **desmarcados**, então um veículo novo já entra marcado. Sem nenhum marcado, os botões de exportar ficam desativados.

## Planilha CSV (`exportCsv`)

- **Dados:** `backupData(vehicleIds)` lê os dados. `csvExpenses` junta cada despesa ao seu abastecimento e às linhas, e `expensesCsv` gera o texto.
- **Formato pt-BR:**
  - separador `;`;
  - vírgula decimal, sem separador de milhar;
  - datas `dd/MM/yyyy HH:mm`;
  - BOM no início para os acentos;
  - um campo com `;`, aspas ou quebra de linha vai entre aspas.
- **Linhas:** uma por despesa, em ordem de data. Um abastecimento com dois combustíveis junta os valores com " + ".
- **Colunas:** Data, Veículo, Placa, Categoria, Descrição, Valor (R$), Odômetro (km), Local, Pagamento, Combustível ou energia, Quantidade (L, m³ ou kWh), Preço por unidade (R$), Tanque cheio ou carga completa, Desconto (R$), Observações.
- **Arquivo:** `kustocar-despesas-<yyyy-MM-dd>.csv`.

## Backup JSON (`exportBackup`)

```json
{
  "format": "kustocar-backup",
  "version": 1,
  "exportedAt": "2026-11-27T12:00:00.000Z",
  "vehicles": [],
  "expenses": [],
  "expenseItems": [],
  "fuelings": [],
  "fuelingLines": [],
  "reminders": [],
  "images": { "1732712345-foto.jpg": "<base64>" }
}
```

- **Conteúdo:** todas as linhas das tabelas ligadas aos veículos escolhidos, com os ids originais.
- **Imagens:** as fotos dos veículos e os comprovantes vão em base64 em `images`, pelo nome do arquivo. Cada arquivo é procurado pelo nome na pasta atual (`imageFile`); um que não existe mais fica de fora.
- **Arquivo:** `kustocar-backup-<yyyy-MM-dd>.json`.

## Restauração (`pickBackup` + `restoreBackup`)

1. **Escolha:** `pickBackup()` abre o seletor de arquivos (`expo-document-picker`).
   - Cancelar devolve `null`.
   - Um arquivo que não passa no `backupSchema` devolve `'invalid'`, e a tela avisa "Arquivo inválido".
2. **Confirmação:** a tela informa quantos veículos e despesas o backup tem e avisa que tudo o que existe será apagado. A ação não pode ser desfeita.
3. **Imagens:** são gravadas primeiro numa pasta temporária (`images-restore`). Se alguma falhar, a pasta é apagada e nada muda.
4. **Banco:** `restoredData()` prepara os dados.
   - Cada foto e comprovante passa a apontar para a pasta `images` do app, ou fica `null` se a imagem não veio no backup.
   - `notification_id` é limpo.
   - Uma repetição de despesa recorrente cuja original não veio no backup fica com `recurringFromId` nulo (`withoutMissingRecurrenceSource`).
5. `replaceAllData()` apaga todos os veículos (o resto vai em cascata) e grava o backup **numa transação**, em lotes de 500 linhas. Se uma referência estiver quebrada, as chaves estrangeiras derrubam a transação, a pasta temporária é apagada e nada muda.
6. **Troca das imagens:** só depois do banco gravado, a pasta `images` é apagada e a temporária é renomeada para `images`.
7. **Veículo ativo:** passa a ser o primeiro do backup.
8. **Avisos:** são reagendados (`syncReminderNotifications`). Os passos 7 e 8 rodam mesmo se a troca das imagens falhar, porque o banco já mudou.

### Validação e segurança

- **Esquema:** `backupSchema` (zod) confere formato, versão, enums e tipos de cada tabela.
- **Nomes de imagem:** precisam ser um nome simples de arquivo, sem `/`, `\`, `\0`, `.` ou `..`. Assim uma imagem do backup só pode ser gravada dentro da pasta `images`.
- **Conteúdo das imagens:** precisa ser base64 válido (`isBase64`). Sem isso o Android grava bytes sem sentido sem acusar erro e a foto volta quebrada; com a validação, o arquivo é recusado como "Arquivo inválido" antes de qualquer mudança. A verificação é um laço, não regex, porque uma foto tem megabytes de texto.
- **Backups antigos:** backups de antes da motorização são aceitos. `powertrain` vira `combustao` e `batteryCapacityKwh` vira `null` (`.default` no schema). O mesmo vale para os campos de recorrência das despesas (`recurrence`, `recurringFromId`, `recurrenceGeneratedUntil`) e para a localização dos abastecimentos (`latitude`, `longitude`): faltando, viram `null`.
- **Repetições sem a original:** se a original de uma despesa recorrente mudou de veículo, as repetições já lançadas continuam no veículo antigo. Num backup só desse veículo, elas apontariam para uma despesa que não está no arquivo, e a chave estrangeira derrubaria a restauração inteira. Por isso `withoutMissingRecurrenceSource` zera esse vínculo na exportação (`backupData`) e, para arquivos antigos, na restauração (`restoredData`). A repetição volta como despesa comum, sem o vínculo.
- **Localização no backup:** as coordenadas dos abastecimentos vão no JSON, em texto claro. Quem compartilhar o arquivo compartilha os locais. O CSV de despesas não traz a localização.

### Ao mudar o banco

Se uma coluna nova precisar ir para o backup:

1. Acrescente o campo ao schema da tabela em `src/domain/backup.ts`.
2. Para um campo novo, use `.default(...)` para que os backups antigos continuem válidos.
3. Só aumente `BACKUP_VERSION` se a mudança não puder ser lida com valores padrão.
4. Atualize `backup.test.ts` e, se for o caso, as colunas do CSV.

## PDF do relatório

Função: `exportReportPdf` (`src/export/reportPdf.ts`).

- **O que exporta:** só o que está na tela de Relatórios: o veículo escolhido nos chips e o período (3, 6 ou 12 meses).
- **Confirmação:** antes de exportar, um alerta diz o que será exportado e lembra que a exportação completa fica em Início › Ajustes (engrenagem no topo) › Seus dados.
- **Quando aparece:** o botão de exportar só existe quando há despesa no período.
- **Conteúdo:** `reportHtml()` monta um HTML com o mesmo conteúdo da tela:
  - título com o veículo e a placa;
  - período por extenso ("junho de 2026 a novembro de 2026") e data de geração;
  - total, média mensal e barras por mês (com os valores até 6 meses; em 12 meses, só as barras);
  - categorias com percentuais e barras;
  - km rodados e custo por km.

  Textos vindos da pessoa (nome, placa) são escapados.
- **Geração:** `expo-print` (`printToFileAsync`).
  - Margens: no iOS vêm da opção `margins`; no Android, do `@page { margin }` do HTML.
  - `-webkit-print-color-adjust: exact` faz as cores de fundo (barras) saírem no PDF.
- **Nome:** o `expo-print` grava com nome aleatório. O arquivo é renomeado (`File.moveSync`) para `kustocar-relatorio-<veiculo>-<N>-meses-<yyyy-MM-dd>.pdf` e então compartilhado.

## Compartilhamento

CSV e JSON são gravados no cache (`Paths.cache`) e abertos na folha de compartilhamento do sistema (`expo-sharing`), com tipo MIME e UTI do iOS:

| Arquivo | MIME               | UTI                                  |
| ------- | ------------------ | ------------------------------------ |
| CSV     | `text/csv`         | `public.comma-separated-values-text` |
| JSON    | `application/json` | `public.json`                        |
| PDF     | `application/pdf`  | `com.adobe.pdf`                      |

Se algo falhar, a tela mostra "Não foi possível…" e "Tente de novo." e registra o erro com `console.warn`.

## Imagens (fotos e comprovantes)

- **Origem:** `ImageField` (`src/components/form/ImageField.tsx`) pega a imagem da câmera ou da galeria (`expo-image-picker`, qualidade 0,7). Pede a permissão da câmera quando é preciso.
- **Onde fica:** o arquivo escolhido fica no cache, então `saveImage()` (`src/files/images.ts`) o copia para `Paths.document/images/<timestamp>-<nome>`. O banco guarda a URI desse arquivo (`photo_uri`, `receipt_uri`).
- **Como abrir:** nunca use a URI gravada direto. No iOS, o caminho da pasta do app pode mudar, por exemplo, numa atualização. `currentImageUri(uri)` (para exibir) e `imageFile(uri)` (para ler o arquivo), em `src/files/images.ts`, procuram a imagem pelo nome na pasta atual. O nome não é codificado de novo, e as imagens já salvas não precisam de migração.
- **Textos de permissão:** ficam no plugin `expo-image-picker` do `app.json`. O microfone não é pedido.
- **Limpeza:** `cleanUnusedImages()` apaga os arquivos da pasta que nenhum veículo ou despesa usa mais.
  - **Como compara:** pelo nome do arquivo (`unusedImageNames` em `src/domain/images.ts`), porque no iOS o caminho da pasta do app pode mudar entre versões. Um arquivo usado por mais de um registro (despesa ou abastecimento duplicado) só sai quando nenhum o usa.
  - **Espaços, acentos e símbolos:** sem estes cuidados, uma imagem em uso poderia ser apagada.
    - `File.name` já vem decodificado, então o nome da URI também é decodificado (`minha%20foto.jpg` vira `minha foto.jpg`).
    - Isso é feito **uma vez só**: num backup restaurado, o próprio nome do arquivo pode ter `%20`, e a URI, `%2520`.
    - Os dois nomes usam a mesma forma Unicode (NFC), porque um acento pode ser gravado de duas formas.
    - Se não der para decodificar (um `%` solto), o nome é comparado como está.
    - Essa conversão vale só para a limpeza. O backup e `imageFile` usam o nome como está na URI (`imageName`).
  - **Quando roda:**
    - ao abrir o app, o que pega imagens de formulários cancelados;
    - depois de remover um veículo ou uma despesa;
    - depois de salvar a edição de veículo, despesa, abastecimento ou recarga, quando a foto ou o comprovante pode ter sido trocado.
  - **Cuidado:** não chame com um formulário aberto. Uma imagem recém-escolhida e ainda não salva também está "sem uso".
  - **Restauração de backup:** recria a pasta inteira.
