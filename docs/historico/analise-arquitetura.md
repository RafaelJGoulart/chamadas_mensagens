# Análise da arquitetura atual

> **Documento histórico (pré-migração React).** Os caminhos citados
> (`app/...`) referem-se à estrutura antiga e foram mantidos apenas como
> registro. A arquitetura vigente está em [../../ARCHITECTURE.md](../../ARCHITECTURE.md).

Registro da leitura do código antes da migração para React. Serve de
referência para as fases seguintes: nada aqui muda regra de negócio.

## Camadas

| Camada | Onde | Observação |
|---|---|---|
| Entrada | `app/app.py` | `create_app`, 10 blueprints, CSRF, migrações de inicialização |
| Rotas | `app/routes/*.py` | 31 endpoints; quase todos renderizam Jinja e redirecionam |
| Serviços | `app/services/*.py` | validação, frequência, estatísticas, matérias, relatório |
| Modelos | `app/models/*.py` | SQLAlchemy + SQLite em `data/sistema.db` |
| Templates | `app/templates/` | `base.html`, macros e uma pasta por domínio |
| Estáticos | `app/static/` | `css/style.css`, `js/app.js`, `icons/*.svg` |

## O que já é reaproveitável

- **3 macros Jinja**: `icone`, `barra_pesquisa`, `contagem_pesquisa`.
- **2 endpoints JSON**: `POST /chamadas/<id>/presenca/<aluno>` e
  `POST /chamadas/<id>/materia/<materia>`.
- **Serviços puros** (`frequencia`, `estatisticas`, `validacao`): não conhecem
  HTML e podem alimentar a API sem alteração.
- **Sprite de ícones**: `app/static/icons/*.svg` (Feather, 26 usados). O
  `Icon` do React é gerado a partir desses arquivos.

## Duplicação nos templates

| Bloco | Ocorrências |
|---|---|
| Cabeçalho de página (`pagina-cabecalho`) | 16 |
| Bloco de ações da linha (`acoes`) | 12 |
| Campo `csrf_token` | 32 |
| Envoltório de tabela (`tabela-envolve`) | 8 |
| Estado vazio (`estado-vazio`) | 9 |

Esses blocos viram componentes (`PageHeader`, `RowActions`, `DataTable`,
`EmptyState`) e o CSRF passa a ser tratado pelo cliente HTTP.

## Problemas confirmados

1. **Modal de confirmação** (`app/static/js/app.js`): o `<h2>` é criado mas o
   código anexa a variável errada (`titulo` em vez de `hTitulo`). O título não
   entra no DOM, o `aria-labelledby` aponta para um id inexistente e aparece
   "undefined" quando `data-confirma-titulo` não é informado.
2. **Flash**: ao sumir, recebe `opacity: 0` mas o nó permanece, deixando um
   espaço vazio no layout.
3. **Formulário de lançamento duplicado**: `chamadas/nova.html` e
   `chamadas/turma.html` têm versões que já divergiram (textarea vs input,
   lista vs coluna). Vira um único `AttendanceForm`.
4. **Estilos inline**: larguras de barra e margens espalhadas por 7 templates.
5. **Acessibilidade**: modal de confirmação só foca um botão e não prende o
   foco; o menu de presença depende de mouse; alguns botões só com ícone não
   têm `aria-label`.
6. **Sprite sincronizado à mão**: `_sprite.html` repete SVGs que já existem em
   `app/static/icons`. O gerador do React elimina essa duplicação.

## Divergências em relação ao pedido inicial

- **Não há autenticação.** O sistema é de usuário único local. A sessão Flask
  existe apenas para o token CSRF e para os flashes.
- **O design system é claro por padrão**; o app atual é escuro por padrão.
  A migração também é um redesign visual.
- **O mock mostra 4 estados de presença**, mas o domínio tem 3:
  `frequente`, `ausente`, `reposicao`.
- **`chamadas/index.html` é template morto**: `/chamadas` redireciona para
  `/turmas`.
- **O nome do aluno em atributo HTML não é falha de segurança**: o Jinja
  autoescapa. É apenas dívida de legibilidade; o React resolve naturalmente.

## Regras que não podem mudar

- Frequência = `(frequente + reposicao) / total`, arredondada em 1 casa.
- `>= 50%` é frequente; não existe regra de aprovação/reprovação.
- Uma chamada por turma/data/matéria.
- Reposição só é registrada depois do lançamento da chamada.
- Banco, backups e permissões permanecem iguais.
