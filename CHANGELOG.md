# Changelog

Todas as mudanças relevantes do Sistema de Chamadas.
O formato segue, de forma simplificada, o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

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
- Registro da migração em `docs/migracao-react.md`.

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
