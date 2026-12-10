# Changelog

Todas as mudanças relevantes do Sistema de Chamadas.
O formato segue, de forma simplificada, o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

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
