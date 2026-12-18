# Changelog

Todas as mudanças relevantes do Prisma.
O formato segue, de forma simplificada, o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

### Alterado

- Reorganização interna sem mudança de comportamento, interface ou dados:
  backend em `backend/`, dependências e scripts operacionais em
  `infrastructure/`, documentação e protótipos em `docs/` e ícones de origem
  em `frontend/src/assets/icons/`. Novas rotas de documentação:
  `ARCHITECTURE.md` (arquitetura e preparação multiusuário) e
  `docs/contexto.md` (resumo técnico), com registros históricos em
  `docs/historico/`.

## [2.2.0] — 2026-12-17

### Adicionado

- Lançamento de nova chamada direto na matriz da turma: uma coluna destacada no
  final da tabela reúne data, conteúdo, observação e os checkboxes dos alunos,
  com clique esquerdo para marcar/desmarcar presença e sem sair da tela ou abrir
  janelas.
- Criação de chamada com presenças já marcadas em uma única requisição
  (`presencas` opcional no `POST /api/chamadas`), validando estado, matrícula e
  a situação da reposição.
- Edição de matérias incorporada à tela de edição do curso (`/cursos/<id>/editar`),
  com inclusão, renomeação e remoção de matérias na mesma transação de nome e
  descrição; a rota antiga `/cursos/<id>/materias` redireciona para a edição.

### Alterado

- A tela de nova chamada escolhe turma e matéria e abre a matriz já com a nova
  coluna pronta; a matriz também permite lançar a primeira chamada quando a
  matéria ainda não tem aulas.
- Enquanto a nova chamada está aberta, as colunas já lançadas recebem uma
  camada preta translúcida, mantendo em destaque os nomes dos alunos e a nova
  coluna.
- Matérias com chamadas lançadas continuam sem poder ser removidas, com aviso
  na própria lista de matérias do curso.
- `PATCH /api/cursos/<id>` aceita a lista `materias` e valida nomes duplicados,
  lista vazia e exclusão de matéria com chamadas de forma atômica.

### Removido

- Tela separada de matérias do curso (`/cursos/<id>/materias` foi mantida como
  redirecionamento para a edição do curso).

## [2.1.0] — 2026-12-17

### Adicionado

- Novo estado de presença **Transferência** (azul `#0D6EFD`, símbolo `⇄`) na
  matriz, no menu de estados e no design system, com situação de reposição
  própria (**dispensada** ou **pendente**) separada do estado de frequência.
- Indicadores de transferências e de reposições pendentes no painel, nos
  relatórios, no PDF mensal e na API.
- Coluna `presencas.reposicao_pendente` com check constraints e migração
  idempotente que reconstrói `presencas` em bancos SQLite antigos preservando
  todos os registros, ids e observações.

### Alterado

- Menu superior substituído por menu lateral fixo em toda a altura da
  viewport, com grupos de navegação, ícones, rolagem própria e versão visível;
  a área de conteúdo também tem rolagem independente e os diálogos rolam
  apenas o próprio corpo.
- Transferência não conta como presença real nem como falta: fica fora do
  denominador da frequência e das contagens de faltas, não gera mensagem
  automática de ausência e quebra a sequência de faltas consecutivas.
- Ao sair de transferência, a origem é preservada em `presencas.observacao`
  (incluindo `Reposição de conteúdo transferido.` quando o novo estado é
  reposição), sem alterar registros de outras chamadas.
- PATCH de presença aceita `reposicao_pendente` e recusa combinações
  inconsistentes com HTTP 400.

## [2.0.0] — 2026-12-05

### Adicionado

- SPA em React 19 + TypeScript, com Vite, React Router e TanStack Query.
- Design system navegável em `/design-system`.
- Gráficos com ApexCharts no painel, nos relatórios e na matriz de chamadas.
- Tema claro e escuro com preferência salva no navegador.
- Documentação visual em `docs/design-system.html` e capturas no README.
- Registro da migração em `docs/historico/migracao-react.md`.

### Alterado

- Identidade visual migrada de verde para azul, mantendo as cores semânticas
  (verde = frequente, amarelo = reposição/atenção, vermelho = ausente).
- Favicons e cabeçalho do relatório em PDF atualizados para a nova paleta.
- README reescrito com capturas de tela e versão 2.0.

### Removido

- Templates Jinja da interface antiga.

## [1.0.0] — 2026-09-17

### Adicionado

- Cadastro de cursos, matérias, turmas, alunos e matrículas.
- Matriz de chamadas por turma e matéria, com presenças frequente, reposição e
  ausente.
- Painel mensal, relatório em PDF e tela de contato com WhatsApp.
- Importação de planilhas pela tela e pelo terminal.
- Backup e restauração do banco SQLite.
