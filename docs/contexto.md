# Contexto do Projeto — Prisma

Este arquivo resume o estado atual do projeto para que outro chat/agente
continue trabalhando sem precisar explorar o código do zero.

---

## 1. O que é

Sistema **local** de chamadas e frequência para turmas de Informática.
Usuário único (um professor), sem login, sem nuvem, sem APIs externas.
Roda em `http://127.0.0.1:5000`. **Versão atual: 2.2.0** (ver `CHANGELOG.md`).

Tecnologias:

- **Servidor:** Python 3.12, Flask 3.1.3, Flask-SQLAlchemy 3.1.1,
  SQLAlchemy 2.0.52 e SQLite em `data/sistema.db`;
- **Front-end:** React 19 + TypeScript, Vite 8, React Router 7,
  TanStack Query 5 e ApexCharts (licença comunitária gratuita), sem
  biblioteca de UI e sem Redux;
- **Estilo:** CSS Modules + tokens em CSS variables (tema claro/escuro),
  fonte Figtree self-hosted e ícones Feather;
- **Relatórios/importação:** `reportlab` (PDF com fontes Lato) e `openpyxl`
  (planilhas), ambos no `infrastructure/requirements.txt`.

A interface Jinja antiga foi **removida**. O Flask serve uma API JSON em
`/api` e o build do SPA React na raiz (`/`).

---

## 2. Status: MIGRAÇÃO CONCLUÍDA

Todas as telas estão em React:

- Início/painel (indicadores do mês, turmas e chamadas recentes);
- Alunos (lista, cadastro, edição, exclusão e matrícula no cadastro);
- Cursos e matérias (CRUD unificado na edição do curso, ordem canônica e
  bloqueio de exclusão com chamadas);
- Turmas (CRUD, troca de curso com migração para a matéria Neutra);
- Matrículas (lista, cadastro, edição e exclusão);
- Chamadas (lista, lançamento e matriz de presenças por matéria);
- Relatórios (frequência, ausências, baixa frequência e PDF mensal);
- Contato (baixa frequência + modal de WhatsApp);
- Importação de planilhas (upload dos dois `.xlsx`, com backup automático);
- Design system (`/design-system`).

Front-end em `frontend/`; o build gerado em `frontend/dist/` **não** é
versionado e precisa ser refeito a cada mudança (`npm.cmd run build`).

---

## 3. Estrutura do projeto

```
SistemaChamadas/
├── backend/
│   ├── app.py               → create_app(), registra API, SPA e CSRF;
│   │                          delega as migrações para migrations.py
│   ├── config.py            → caminhos relativos (data/, backups/, logs/),
│   │                          banco padrão e override SISTEMA_DATABASE_PATH
│   ├── extensions.py        → db = SQLAlchemy()
│   ├── migrations.py        → migrações idempotentes no startup
│   ├── models/              → Curso, Turma, Aluno (3 fones), Matricula,
│   │                          Chamada, Presenca, Contato, Materia,
│   │                          MensagemEnviada
│   ├── api/                 → API JSON: alunos, cursos, matérias, turmas,
│   │                          matrículas, chamadas, relatórios, importação,
│   │                          saúde/CSRF/opções
│   ├── services/            → regras de negócio: validação, frequência,
│   │                          estatísticas (+WhatsApp), matérias (ordem
│   │                          canônica), relatório + PDF, importação
│   ├── security/            → proteção CSRF (csrf.py; base para futura
│   │                          autenticação/autorização)
│   └── static/fonts/        → Lato TTF usadas no relatório PDF
├── frontend/
│   ├── src/
│   │   ├── app/providers.tsx    → TanStack Query + Toast
│   │   ├── components/base/     → Button, IconButton, Icon, Badge, Alert, Toast
│   │   ├── components/form/     → Field, Input, Select, Textarea, Checkbox,
│   │   │                          Radio, Toggle
│   │   ├── components/layout/   → AppShell, PageHeader, Card, EmptyState,
│   │   │                          DataTable, Tabs, Modal, ConfirmDialog
│   │   ├── components/product/  → SearchBar, MonthYearFilter, RowActions,
│   │   │                          AttendanceCheckbox, AttendanceMatrix,
│   │   │                          AttendanceForm, ProgressBar, ClassCard,
│   │   │                          WhatsAppModal, Grafico
│   │   ├── hooks/               → useTheme, useApi, useTableFilter, useToast
│   │   ├── services/api.ts      → fetch + CSRF + erros da API
│   │   ├── lib/                 → formatação e normalização
│   │   ├── pages/               → uma pasta por domínio + Inicio/DesignSystem
│   │   ├── styles/              → fontes, tokens e base
│   │   ├── assets/              → fontes Figtree e SVGs de origem dos ícones
│   │   └── types/models.ts      → tipos do domínio
│   ├── scripts/gerar-icones.mjs → SVGs em src/assets/icons → ícones React
│   └── vite.config.ts           → base / + proxy /api para o Flask
├── data/                    → banco SQLite e secret_key (fora do Git)
├── backups/                 → cópias do banco (fora do Git)
├── logs/                    → reservado para logs (fora do Git)
├── seed/                    → cópias .sql do banco (fora do Git)
├── Export_*.xlsx            → planilhas de exportação (fora do Git)
├── infrastructure/
│   ├── requirements.txt     → dependências Python
│   └── scripts/
│       ├── iniciar.bat              → pendrive (1º plano, abre navegador)
│       ├── iniciar_debug.bat        → desenvolvimento no PC
│       ├── backup.bat               → cópia do banco
│       ├── gerenciar_dados_teste.py → popular/resetar/resumo do banco
│       ├── importar_excel.py        → CLI de importação (mesmo serviço da tela)
│       └── seed_banco.py            → exportar/restaurar/resumo do banco (.sql)
├── docs/
│   ├── design-system.html   → documentação visual navegável
│   ├── modelo-banco-dados.puml → diagrama PlantUML do banco
│   ├── contexto.md          → este arquivo
│   ├── historico/           → análise pré-React e plano de migração
│   ├── prototipos/          → protótipo da tela de login (não integrado)
│   ├── referencias/feather/ → coleção original de ícones (referência)
│   └── img/                 → imagens do README
├── ARCHITECTURE.md          → arquitetura atual e preparação multiusuário
├── CHANGELOG.md
├── README.md
└── .gitignore               → data/, backups/, seed/*.sql, *.xlsx, logs/ e
                               frontend/dist/ fora do Git
```

---

## 4. Banco de dados (`data/sistema.db`)

> O banco começa vazio. A importação dos exports de set/2026 gera o curso
> "Informatica", 7 turmas com o código oficial (QAMC170002, QAMC190003,
> SBMC080005, SBMC100005, SBMC133005, SGMC170003, SGMC190004), 109 alunos
> únicos (99 ativos) e 110 matrículas (99 ativas).

### Aluno — 3 telefones
`telefone`, `celular`, `comercial` (String 30, anuláveis) + `responsavel`.
`telefone_responsavel` saiu do modelo; a coluna física antiga permanece
ignorada em bancos existentes. Migração idempotente no startup copia
`telefone_responsavel` para `celular` onde estiver vazio.

### Demais modelos
- **Curso**: nome único; cascade para turmas; relação `materias`.
- **Turma**: `dia_semana` (check), horários `Time`, `ativa`.
- **Matricula**: aluno + turma, datas, `ativa`.
- **Materia**: curso → matérias; `UniqueConstraint(curso_id, nome)`;
  chamadas **sem cascade** (matéria com chamadas não pode ser apagada).
- **Chamada**: `materia_id` (FK anulável) + índice por data; em bancos criados
  do zero vale `UniqueConstraint(turma_id, data, materia_id)`.
- **Presenca**: `UniqueConstraint(chamada_id, aluno_id)`, estados
  `ausente`/`frequente`/`reposicao`/`transferencia` e
  `reposicao_pendente` (boolean, default 0; só pode ser 1 quando o estado é
  `transferencia`, garantido por check constraint); cascade delete-orphan via
  Chamada. Migração idempotente no startup reconstrói a tabela em bancos
  antigos preservando ids, estados e observações; bancos novos já nascem com
  o schema atual.
- **Contato**: existe, sem UI (decisão da spec).
- **MensagemEnviada** (`mensagens_enviadas`): histórico dos envios de
  contato. Guarda snapshot de aluno, turma, telefone, situação, mensagem
  efetivamente enviada, data/hora e `chave_evento` única (idempotência).
  Não é apagado ao excluir aluno nem na importação (só perde o vínculo
  `aluno_id`). Criada automaticamente por `db.create_all()` no startup.

---

## 5. API JSON

Prefixo `/api`. Escritas exigem `X-CSRF-Token` (ou campo `csrf_token`).

| Método | Rota | Retorno |
|---|---|---|
| GET | `/api/health` | `{ ok, versao }` |
| GET | `/api/csrf` | `{ csrf_token }` |
| GET | `/api/opcoes` | dias, meses, status e ano/mês atuais |
| GET | `/api/alunos?q=&status=` | alunos (busca sem acento) |
| GET | `/api/alunos/<id>` | aluno ou 404 |
| POST | `/api/alunos` | cria aluno; aceita `turma_id` para matricular |
| PATCH | `/api/alunos/<id>` | atualiza os campos enviados |
| DELETE | `/api/alunos/<id>` | remove aluno e vínculos |
| GET | `/api/cursos` | cursos, com nº de turmas |
| GET | `/api/cursos/<id>` | curso ou 404 |
| POST | `/api/cursos` | cria curso (com matéria Neutra) |
| PATCH | `/api/cursos/<id>` | atualiza nome/descrição e, se enviada, substitui a lista `materias` na mesma transação |
| DELETE | `/api/cursos/<id>` | remove curso e vínculos |
| GET | `/api/materias?curso_id=` | matérias do curso, com nº de chamadas |
| POST | `/api/materias` | cria matéria no curso |
| PATCH | `/api/materias/<id>` | renomeia matéria |
| DELETE | `/api/materias/<id>` | remove matéria sem chamadas |
| GET | `/api/turmas?ativa=1&curso_id=` | turmas, com curso e nº de alunos |
| GET | `/api/turmas/<id>` | turma ou 404 |
| POST | `/api/turmas` | cria turma |
| PATCH | `/api/turmas/<id>` | atualiza os campos enviados |
| DELETE | `/api/turmas/<id>` | remove turma e vínculos |
| GET | `/api/matriculas?q=` | matrículas (busca sem acento) |
| GET | `/api/matriculas/<id>` | matrícula ou 404 |
| POST | `/api/matriculas` | cria/reativa matrícula |
| PATCH | `/api/matriculas/<id>` | atualiza aluno/turma/situação |
| DELETE | `/api/matriculas/<id>` | remove matrícula |
| GET | `/api/chamadas?turma_id=` | chamadas, mais recentes primeiro |
| GET | `/api/chamadas/<id>` | chamada ou 404 |
| GET | `/api/chamadas/turma/<id>?materia=` | matriz (chamadas, alunos e frequência) |
| POST | `/api/chamadas` | cria chamada; aceita `presencas` opcional (`aluno_id`, `estado`, `reposicao_pendente`) e as não informadas nascem ausentes |
| PATCH | `/api/chamadas/<id>/presenca/<aluno_id>` | altera estado e `reposicao_pendente` (só para transferência); devolve `estado`, `reposicao_pendente`, `observacao` e `frequencia` |
| PATCH | `/api/chamadas/<id>/materia/<materia_id>` | move a chamada de matéria |
| DELETE | `/api/chamadas/<id>` | remove chamada e presenças |
| GET | `/api/relatorios/indicadores` | alunos ativos e turmas ativas |
| GET | `/api/relatorios/frequencia?turma_id=` | frequência por turma |
| GET | `/api/relatorios/mensal?ano=&mes=` | resumo mensal por turma |
| GET | `/api/relatorios/baixa-frequencia?ano=&mes=` | alunos abaixo de 50% |
| GET | `/api/relatorios/contato?ano=&mes=` | alunos com faltas consecutivas e situação |
| POST | `/api/relatorios/mensagens-enviadas` | registra um envio (idempotente por `chave_evento`) |
| GET | `/api/relatorios/mensagens-enviadas/excel` | histórico de envios em `.xlsx` |
| GET | `/api/relatorios/alunos-ausentes?limite=` | alunos com mais ausências |
| GET | `/api/relatorios/pdf?ano=&mes=` | relatório mensal em PDF |
| POST | `/api/importacao` | importa os dois `.xlsx` e substitui os dados |

As rotas chamam os serviços existentes para não duplicar regra de negócio.
Regra preservada: ao trocar o curso de uma turma, as chamadas antigas migram
para a matéria "Neutra" do curso de destino; se houver mais de uma chamada na
mesma data, a troca é recusada com as datas conflitantes.

---

## 6. Regras de frequência e matriz

```
frequência = (frequente + reposicao) / total   ·   >= 50% = frequente
total = registros exceto transferencia
```

- **Transferência** (`transferencia`, azul `#0D6EFD`, símbolo `⇄`) não conta
  como presença real nem como falta: fica fora do denominador e das contagens
  de faltas, não gera mensagem automática de ausência e quebra a sequência de
  faltas consecutivas. Tem situação própria de reposição
  (`reposicao_pendente`: `true` = pendente, `false` = dispensada), separada do
  estado de frequência; combinações inválidas (pendente fora de transferência)
  são recusadas na API (400) e no banco.
- Ao sair de `transferencia`, a origem é anotada em `presencas.observacao`
  (`Origem: transferência.`; em `reposicao`, também
  `Reposição de conteúdo transferido.`), sem sobrescrever anotações anteriores
  nem alterar outras chamadas.
- **Matriz** (`/chamadas/turma/<id>?materia=`): linhas = alunos ativos
  matriculados; colunas = chamadas da matéria em ordem cronológica; cada célula
  é um checkbox com quatro estados (frequente, ausente, reposição,
  transferência). O menu do botão direito (ou Shift+Enter/tecla Menu) escolhe o
  estado e, na transferência, a situação da reposição (pendente/dispensada);
  em chamadas já lançadas, o clique esquerdo não altera nada; no fluxo de
  lançamento, o clique alterna presente/ausente. Célula de transferência
  pendente mostra um ponto no canto.
- **Últimas colunas:** sinalização de coordenação e frequência total do aluno;
  ao lançar uma nova chamada, uma coluna extra destacada (fixa à direita)
  aparece no final da tabela.
- **Mover chamada:** select no topo de cada coluna envia
  `PATCH /api/chamadas/<id>/materia/<mid>` (mesmo curso; bloqueia duplicata
  turma/data/matéria).
- **Nova chamada:** o botão na matriz abre a coluna destacada inline (sem sair
  da tela e sem modais), com data, conteúdo, observação, checkboxes de presença
  e botões Lançar/Cancelar; enquanto aberta, as demais colunas recebem uma
  camada preta translúcida e só os nomes dos alunos e a nova coluna ficam em
  destaque. O clique esquerdo alterna ausente/frequente e o botão direito
  escolhe os demais estados. Ao salvar, envia `POST /api/chamadas`
  com `presencas` e fecha a coluna. A tela `/chamadas/nova` apenas escolhe
  turma/matéria e abre a matriz com `?nova=1`; quando a matéria ainda não tem
  chamadas, a matriz aparece direto com a coluna de lançamento.
- **Editar curso:** `/cursos/<id>/editar` edita nome, descrição e a lista de
  matérias (adicionar, renomear, remover; bloqueia remover matéria com
  chamadas e exige ao menos uma matéria). `/cursos/<id>/materias` redireciona
  para essa tela.
- **Excluir chamada:** lixeira no topo da coluna, com confirmação.

---

## 7. Contato (`/contato`)

Alunos ativos, sem flag de coordenação, separados em três áreas pela
quantidade de faltas consecutivas no fim do histórico até o mês selecionado:
**Uma falta consecutiva**, **Duas faltas consecutivas** e **Faltas frequentes**
(3 ou mais). Cada área mostra título, quantidade de alunos, tabela própria
(nome, responsável, turmas, contato, frequência e faltas seguidas) e estado
vazio informativo. O botão **Mensagem** abre o modal com o texto da situação
editável e um link `wa.me` por telefone válido (aluno e responsável). Ao
clicar no telefone, o envio é registrado em `mensagens_enviadas` com a versão
final do texto e chave idempotente (sem duplicar o mesmo clique). Sem número,
a linha não oferece o botão.

---

## 8. Relatórios e PDF (`/relatorios`)

- Frequência por turma, alunos com mais ausências e alunos abaixo de 50% no mês;
- Filtro de mês/ano;
- Indicadores e relatórios expõem `total_transferencias` e
  `transferencias_pendentes`; transferências não entram em presenças, faltas,
  frequência nem nas listas de baixa frequência/contato;
- Botão **Baixar PDF do mês** (`GET /api/relatorios/pdf`), com resumo geral,
  meta de presença (todos exceto coordenação), casos de coordenação e
  detalhamento por turma. Fontes Lato embutidas; não depende de internet. O PDF
  informa o total de transferências do mês e quantas têm reposição pendente;
- Botão **Relatório de mensagens enviadas**
  (`GET /api/relatorios/mensagens-enviadas/excel`), em Excel com as colunas
  Data do envio, Nome do aluno, Turma, Contato utilizado e Mensagem enviada,
  formatado para impressão (paisagem, cabeçalho repetido, ajuste de largura).

---

## 9. Importação de planilhas (`/importacao`)

- Recebe a planilha de cadastro e a planilha de chamadas (.xlsx);
- **Substitui todos os dados** em um único commit (rollback em erro) e gera
  backup automático em `backups/sistema_pre_importacao_<data>.db`;
- Regras: turma nomeada pelo código oficial; `dia_semana` derivado das datas;
  matrícula ativa só com Status Contrato = "Ativo"; aluno ativo se tiver
  matrícula ativa; não-ativos marcados como presentes na planilha entram como
  **ausentes**;
  telefones limpos (`;`/`|`), priorizando o responsável com fallback para o aluno;
- O CLI `infrastructure/scripts/importar_excel.py` usa o mesmo serviço.

---

## 10. Interface / design system

- Tokens em `frontend/src/styles/tokens.css`; temas claro/escuro via
  `prefers-color-scheme` + preferência salva em `localStorage`
  (`sistema-tema`), aplicada antes da primeira pintura;
- Layout com menu lateral fixo em toda a altura da viewport (`AppShell`), com
  rolagem própria da navegação e da área de conteúdo; em telas estreitas o
  menu vira uma trilha de ícones. Diálogos (`Modal`) limitam a altura à
  viewport e rolam apenas o corpo, mantendo cabeçalho e ações visíveis;
- Figtree self-hosted em `frontend/src/assets/fonts` (sem CDN);
- Ícones Feather gerados de `frontend/src/assets/icons` (`npm.cmd run icones`);
- Gráficos com ApexCharts (Community, gratuito) empacotado no build local,
  sem CDN, com cores adaptadas aos temas claro/escuro;
- Componentes próprios, acessíveis (labels, foco visível, `aria-*`), responsivos;
- Textos da interface em português do Brasil, sentence case.

Documentação visual: `docs/design-system.html`.
Documento histórico da migração: `docs/historico/migracao-react.md`.
Arquitetura atual e preparação multiusuário: `ARCHITECTURE.md`.

---

## 11. Como executar

Produção local (um processo):

```bat
cd frontend
npm.cmd run build
cd ..
python backend\app.py
```

Abra `http://127.0.0.1:5000`. Também funciona com `infrastructure\scripts\iniciar_debug.bat`.

Desenvolvimento do front-end (dois processos):

```bat
python backend\app.py
cd frontend
npm.cmd run dev
```

O Vite atende `http://localhost:5173/` e repassa `/api` para o Flask.
No Windows, use `npm.cmd`/`npx.cmd` (o `npm.ps1` é bloqueado).

---

## 12. Observações para o próximo agente

- Não instalar bibliotecas novas sem justificativa; não reescrever o que funciona.
- O build do React **não** é versionado: rode `npm.cmd run build` antes de
  iniciar sem o Vite.
- `data/`, `backups/`, `seed/*.sql`, `*.xlsx` e `logs/` nunca vão ao Git
  (dados dos alunos).
- `.bat` sem letra fixa; janelas ficam abertas (1º plano + `pause`).
- Scripts temporários de teste ficam em
  `C:\Users\ALUNO 04\AppData\Local\Temp\opencode` ou na raiz e devem ser
  removidos antes do commit.
- Trabalhar em etapas pequenas e testáveis; informar arquivos, como testar e
  próximos passos.
- Tarefas adiadas de propósito (não implementar sem autorização): regras de
  aprovação/reprovação/limite de faltas e UI de `contatos`.

---

## 13. Preparação para multiusuário (somente estrutura)

A versão atual continua **monousuário e sem login**. A organização foi
preparada para evoluir sem misturar responsabilidades:

- `backend/security/` isola a segurança HTTP (hoje só CSRF) das regras de
  negócio em `backend/services/`;
- `backend/api/` é camada fina; autorização e escopo por usuário deverão ser
  aplicados antes de chegar aos serviços;
- `backend/config.py` aceita `SISTEMA_DATABASE_PATH` para isolar outra base;
- preferências de interface (tema) ficam em `localStorage`; configuração
  global fica em `Config`/variáveis de ambiente;
- o plano detalhado (usuários, permissões, colunas de posse, isolamento e
  ordem de migração) está em `ARCHITECTURE.md`.

Nenhuma tabela de usuário, login, cadastro ou autorização foi implementado.
