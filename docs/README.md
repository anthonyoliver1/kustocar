# Documentação do KustoCar

O KustoCar controla os gastos com veículos: despesas, abastecimentos e recargas, vencimentos (IPVA, licenciamento, seguro, revisão) e relatórios. Tudo fica no aparelho, sem servidor e sem conta.

## Documentos

| Documento                                    | Assunto                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| [architecture.md](architecture.md)           | Stack, pastas, camadas, inicialização e convenções                                      |
| [navigation.md](navigation.md)               | Rotas do Expo Router, abas nativas, modais e folhas                                     |
| [foldables.md](foldables.md)                 | Telas largas e dobráveis (iPhone Duo, Pixel Fold): layouts em duas colunas e orientação |
| [design-system.md](design-system.md)         | Cores, tipografia, espaçamentos, temas e ícones                                         |
| [components.md](components.md)               | Catálogo dos componentes de UI, de formulário e das telas                               |
| [database.md](database.md)                   | Tabelas, relações, migrações e repositórios                                             |
| [state.md](state.md)                         | Onde cada tipo de estado fica: banco, stores, formulários e tela                        |
| [business-rules.md](business-rules.md)       | Motorização, consumo, vencimentos, relatórios e categorias                              |
| [notifications.md](notifications.md)         | Avisos de vencimento: plano, agendamento e permissões                                   |
| [location.md](location.md)                   | Localização no abastecimento: ajustes, permissão, mapa e chave do Google Maps           |
| [export-and-backup.md](export-and-backup.md) | CSV, backup JSON, restauração, PDF do relatório e imagens                               |
| [build-eas.md](build-eas.md)                 | Checklist de build e publicação com o EAS                                               |

## Comandos do dia a dia

| Comando                           | Para quê                                       |
| --------------------------------- | ---------------------------------------------- |
| `pnpm exec expo start`            | Servidor de desenvolvimento                    |
| `pnpm android` / `pnpm ios`       | Compila e instala a development build          |
| `pnpm lint`                       | ESLint (configuração do Expo)                  |
| `pnpm typecheck`                  | TypeScript sem gerar arquivos                  |
| `pnpm test`                       | Testes com Jest (`jest-expo`)                  |
| `pnpm db:generate`                | Gera a migração a partir de `src/db/schema.ts` |
| `pnpm exec expo install <pacote>` | Instala pacotes na versão compatível com o SDK |

Rode lint, typecheck e testes antes de considerar uma tarefa pronta.
