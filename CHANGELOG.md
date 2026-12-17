# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/spec/v2.0.0.html).

## [1.3.0] - 2026-12-17

### Adicionado

- Despesa recorrente: em Nova despesa (e na edição), o interruptor "Despesa recorrente" permite escolher a frequência (mensal, trimestral ou anual). Ao abrir o app, as repetições que já venceram são lançadas como despesas comuns, com a mesma categoria, descrição, valor, itens, local, forma de pagamento e observações da original, sem odômetro nem comprovante. Desligar a recorrência interrompe novas repetições e mantém as já lançadas; apagar a original também mantém as cópias. Apagar uma repetição não a recria nem duplica outra, e mudar a data da original continua a partir da última repetição lançada. Ligar a recorrência numa despesa antiga, na edição, vale só daqui para a frente. Duplicar uma despesa recorrente cria uma despesa avulsa.
- Histórico do preço do combustível nos Relatórios: para cada combustível abastecido no veículo (escolhido por chips quando há mais de um), mostra o menor preço pago por litro (ou m³) com data e local, o último preço com a variação em relação à compra anterior, a média, o maior e a lista das compras. Considera todo o histórico, sem depender do período escolhido. A recarga elétrica fica de fora.
- Localização no abastecimento e na recarga: em Ajustes › Localização, a opção Desativado, Opcional ou Sempre. No fim do formulário, o botão "Usar localização" começa conforme o ajuste (desligado no Desativado, ligado no Sempre e, no Opcional, como você o deixou da última vez) e pode ser ligado ou desligado em qualquer modo; só o Opcional lembra a escolha. Ao ligar, o app pede a permissão do sistema, mostra um mapa com o ponto atual para você confirmar e deixa tocar no mapa para ajustar. O local fica só no aparelho e entra no backup. Duplicar um abastecimento não copia o local.

### Alterado

- iOS 17 passa a ser o mínimo (o mapa usa o Apple Maps pelo `expo-maps`).
- Backups e banco de dados ganham três campos nas despesas (recorrência, vínculo com a original e data da última repetição lançada) e dois nos abastecimentos (latitude e longitude). Backups antigos continuam sendo importados. Num backup de um só veículo, uma repetição cuja original está em outro veículo é restaurada sem o vínculo, em vez de impedir a restauração.

### Validação pendente

- Localização no abastecimento: mapa no iOS (Apple Maps) e no Android (com a chave do Google Maps já em `android.config.googleMaps.apiKey`; conferir no Google Cloud a restrição ao pacote e ao certificado do app), permissão negada e bloqueada, os três modos, edição, recarga, telas largas, tema escuro e leitor de tela. Exige novo development build.
- Histórico do preço do combustível nos Relatórios, em iOS e Android, no tema escuro, em telas largas e com leitor de tela.
- Despesa recorrente no iOS e no Android, com o app aberto em dias diferentes, no tema escuro e com leitor de tela. Conferida apenas por testes automatizados e verificação de tipos.

## [1.2.0] - 2026-12-10

### Adicionado

- Comparação entre meses nos Relatórios: tocar numa barra do gráfico de gastos por mês mostra o total daquele mês ao lado do mês anterior, com a diferença em reais e em porcentagem e o valor de cada categoria nos dois meses. Tocar de novo na mesma barra oculta a comparação. O mês atual conta os gastos até hoje e é comparado com o mês anterior inteiro. Despesas com data depois de hoje ficam de fora, como nas barras.

### Validação pendente

- Comparação entre meses no Android, no iPhone Duo aberto e em tablets (duas colunas), no tema escuro e com leitor de tela (anúncio da barra selecionada e do quadro). Conferida só no simulador do iPhone.

## [1.1.0] - 2026-11-28

### Adicionado

- Layout em duas colunas em telas largas (iPhone Duo e dobráveis Android abertos, tablets), que muda ao dobrar ou desdobrar o aparelho. Despesas, Veículos e Ajustes mostram a lista e o detalhe lado a lado. No Android, o app gira em telas grandes; no iPhone Duo aberto, a rotação é do sistema.
- Botão "Nova despesa" na aba Despesas.
- Escolha do veículo em Nova despesa quando há mais de um, começando no ativo. Trocar o veículo limpa o odômetro e, se ele não usa a categoria escolhida, ela passa para Outros.
- Avisos de vencimento por km: chegam ao salvar um odômetro que deixa 500 km ou menos até o limite e ao atingi-lo.
- Foto do veículo no Início, em Trocar veículo e na aba Veículos. Sem foto, ou se ela não abrir, aparece o ícone do veículo.

### Alterado

- "Lembrar da próxima" permite escolher o aviso por data, por km ou pelos dois, definir os prazos e ver quando vence. Antes, o prazo era sempre de 12 meses e, com odômetro, também de 10.000 km.
- Duplicar uma despesa abre o formulário preenchido e só grava ao salvar; antes, a cópia era gravada na hora. As cópias, inclusive de abastecimentos e recargas, começam no veículo ativo. Se ele não usa aquela energia, o abastecimento ou a recarga começa no veículo original.
- Campos de preço com duas casas decimais durante a digitação (5-9-9 vira 5,99). Um preço já salvo com três casas só muda se for editado.
- Nos textos, o preço por litro, m³ ou kWh só mostra a terceira casa decimal quando ela não é zero: R$ 4,19 em vez de R$ 4,190.
- Odômetro com ponto de milhar durante a digitação na despesa e no cadastro de veículo.
- Ícones nativos de cada sistema em todo o app: SF Symbols no iOS e Material Symbols no Android.
- Botão de exportar relatório no iOS como item nativo do cabeçalho. No iPhone Duo aberto na horizontal, ele e "Nova despesa" ficam na barra lateral.
- Barras de rolagem ocultas em todas as telas.
- Interruptores com a bolinha sempre branca, nos dois temas.

### Corrigido

- Fotos e comprovantes que podiam não abrir, e ficar fora do backup, quando o iOS mudava o caminho da pasta do app. Backups já exportados sem essas imagens não mudam: exporte um novo.
- Limpeza de imagens que podia apagar uma imagem em uso com espaço, acento ou símbolo no nome.
- Odômetro do abastecimento e da recarga, que reformatava o texto a cada tecla e podia perder ou trocar dígitos no iOS.
- Cabeçalho das abas transparente sobre o conteúdo antes do iOS 26; agora tem fundo translúcido com desfoque.
- Ícone da aba Despesas, que não aparecia em versões do iOS anteriores à 18.2.
- Valores das parcelas do IPVA quebrados em duas linhas no iPhone Duo.
- Nomes quebrados na legenda dos gastos do mês, no Início, em espaços estreitos.

### Validação pendente

- Foto real do veículo em todas as telas, foto que não abre, e backup e restauração com imagens, em iOS, iPhone Duo e Android.
- Imagens depois de uma mudança real no caminho da pasta do app no iOS e limpeza com arquivos reais de nome com espaço, acento ou símbolo (testadas só com arquivos simulados).
- Recebimento e toque dos avisos por km, em iOS e Android.
- "Lembrar da próxima": salvar, conferir em Vencimentos, mudar a data no calendário e editar.
- Salvar uma despesa duplicada (com pagamento e observações) e duplicar abastecimento e recarga no app.
- Campos de preço e odômetro no Android, no iPhone Duo e com leitor de tela; no iOS, os odômetros do veículo e da recarga, o valor pago, o desconto e o valor dos itens.
- Ícones no iOS 16 e 17, no tema escuro, nas boas-vindas e, no Android, com fonte grande e ao abrir as telas.
- Botões do cabeçalho no iPhone Duo fechado e aberto em retrato.
- Interruptores em iOS e Android, nos temas claro e escuro; no iOS, a bolinha fica sem sombra.

## [1.0.0] - 2026-11-27

### Adicionado

- Cadastro de carros, motos e utilitários a combustão, híbridos, híbridos plug-in e elétricos, com foto, documentos e vencimentos.
- Despesas em 11 categorias, com comprovante, local, odômetro e itens opcionais (o total é a soma dos itens).
- Abastecimentos e recargas com até dois combustíveis, desconto, consumo de tanque cheio a tanque cheio, custo por km, autonomia e comparação etanol × gasolina.
- Vencimentos de IPVA (cota única ou parcelado), licenciamento, seguro e revisões, com "Lembrar da próxima", "Marcar como pago" (com "Desfazer"), "Adiar" e a seção "Pagos recentemente", onde dá para reabrir um pagamento.
- Avisos locais 7 dias e 1 dia antes de cada vencimento, no horário escolhido em Ajustes; tocar no aviso abre Vencimentos filtrada no veículo.
- Início com o veículo ativo, gastos do mês, próximos vencimentos e últimas despesas.
- Relatórios de 3, 6 ou 12 meses com gastos por mês e por categoria, km rodados e custo por km, com exportação em PDF.
- Planilha CSV das despesas, backup completo em JSON com as fotos e restauração do backup.
- Tema claro, escuro ou automático, boas-vindas na primeira abertura e histórico de versões em Ajustes › Sobre.

### Validação pendente

- Toque no aviso de vencimento com o app fechado (aberto pelo aviso), em iOS e Android.
