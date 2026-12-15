# Telas largas e dobráveis

O app se adapta à **largura da janela**, não ao aparelho. Com 600 pt/dp ou mais (`WIDE_MIN_WIDTH`), as telas passam para o layout largo, em duas colunas. Isso vale para:

- iPhone Duo aberto (669 × 951 pt);
- Android dobrável aberto (Pixel Fold);
- tablets.

Fechado, ou numa janela estreita, o layout é o do celular. A regra fica em `src/domain/layout.ts`, com testes, e o hook é `useIsWide()` (`src/hooks/useLayout.ts`). Como depende da janela, dobrar ou desdobrar o aparelho troca o layout na hora, sem perder o que estava na tela.

O design de referência está no projeto "App de despesas do carro", página "Dobráveis" (arquivos `Duo*.dc.html`).

## Orientação

- **`app.json`:** usa `"orientation": "portrait"`. Os iPhones e os celulares Android abrem e ficam em retrato por essa configuração; o iPad aceita as quatro orientações.
- **iOS:** o app não trava nada pelo JS.
  - **iPhone Duo fechado:** a tela externa segue o `app.json` e fica em retrato.
  - **iPhone Duo aberto:** o iOS 27 decide a orientação sozinho e gira com o aparelho, mesmo com o app declarado só para retrato.
  - **Por que não travar no iOS:** uma trava de retrato pedida com o Duo fechado continuava valendo depois de aberto e prendia a tela interna em retrato, sem girar.
- **Android (`useOrientationPolicy()`, no layout raiz):**
  - Destrava a rotação quando o **menor lado** da janela tem 600 ou mais (`isLargeScreen`).
  - Fora disso, trava em retrato: celulares comuns e a tela externa dos dobráveis.
  - O Android 16 também pode ignorar a trava em tela grande. Por isso as telas dependem da largura, nunca da orientação.
- **Mudar a orientação:** mexer no `app.json` só vale depois de uma build nova (`pnpm exec expo run:ios` / `run:android`).

## Navegação

- **iOS:** as abas continuam nativas. No Duo em retrato, a barra fica embaixo; na horizontal, o próprio iOS a põe na lateral.
- **Android:** a barra nativa de baixo continua, também no dobrável. As abas nativas do Expo Router no Android não têm rail lateral, e foi decidido não trocar por abas JS.
- **Ação da tela no iPhone Duo:** aberto na horizontal, o botão do `ScreenAction` vai para a barra lateral, porque é um botão nativo com ícone (veja [navigation.md](navigation.md#botão-na-barra-vertical-do-iphone-duo)).
- **Ordem das abas:** a mesma do celular.
- **Título grande:** desligado em Despesas e Veículos na tela larga. Com duas rolagens lado a lado, o título grande do iOS não acompanha a lista e ficava por cima dela.

## Telas

| Tela                    | Layout largo                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Início                  | Topo (veículo e botões) em largura total e fixo. Embaixo, duas colunas que rolam cada uma por conta própria. À esquerda: gastos do mês, consumo e custo por km. À direita: próximos vencimentos e últimas despesas  |
| Vencimentos             | Filtros quebram em linhas. À esquerda: atrasados e próximos 60 dias. À direita: mais adiante                                                                                                                        |
| Relatórios              | Totais ao lado das barras. Por categoria à esquerda; km rodados e custo por km à direita                                                                                                                            |
| Despesas                | Lista + detalhe. Tocar numa despesa mostra o detalhe ao lado (`ExpenseDetailContent`), com Excluir, Duplicar e Editar no topo. Sem escolha, mostra a primeira da lista filtrada                                     |
| Veículos                | Lista + detalhe. Tocar escolhe o veículo do painel; "Tornar ativo" troca o ativo. O painel mostra Editar, Remover, quatro números (odômetro, este mês, consumo, custo por km) e os vencimentos em aberto do veículo |
| Abastecimento e recarga | Dados à esquerda: veículo, odômetro, linhas, detalhes, observações e comprovante. Resumo à direita: total, mistura, etanol × gasolina e resultado. O botão de salvar continua no rodapé                             |
| Ajustes                 | Seções à esquerda (Aparência, Avisos, Seus dados, Sobre o app) e o conteúdo da escolhida à direita. Sobre o app mostra `AboutContent`                                                                               |

Na horizontal, as telas de lista + detalhe dão um pouco mais de largura ao detalhe (0,8 : 1,2), como no design.

## O que não segue o design

- **Rail lateral no Android:** decisão do projeto (veja Navegação).
- **"Por veículo" em Relatórios:** o relatório do app é de um veículo por vez, escolhido nos chips.
- **"Documentos e seguro" em Veículos:** o app não guarda documentos à parte. O painel mostra os vencimentos em aberto do veículo, com os textos da tela Vencimentos.
- **Salvar no cabeçalho do Abastecimento:** continua no rodapé, como no celular.

## Como adaptar uma tela nova

1. Leia `const wide = useIsWide()`.
2. Para blocos que só mudam de lugar, use `<Columns wide={wide} left={…} right={…} />`. No celular, ele devolve os blocos em sequência, sem envolver.
3. Para lista + detalhe, use duas `ScrollView` lado a lado e guarde o item escolhido em estado. Se ele sumir (removido ou filtrado), mostre o primeiro.
4. Confira no simulador do iPhone Duo e no emulador Pixel 10 Pro Fold, aberto e fechado, em retrato e na horizontal.
