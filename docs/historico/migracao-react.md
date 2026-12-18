# Migração do front-end para React

> **Documento histórico.** Registra decisões e o andamento da migração para
> React; caminhos antigos (`app/...`) foram preservados como contexto. A
> arquitetura vigente está em [../../ARCHITECTURE.md](../../ARCHITECTURE.md).

O Flask é o servidor e a fonte das regras de negócio. O React é a única
interface: a API JSON fica em `/api` e o build do SPA é servido na raiz.

## Decisões

| Tema | Decisão |
|---|---|
| Linguagem | TypeScript |
| Build | Vite + React + React Router + TanStack Query |
| Estilo | Tokens em CSS variables + CSS Modules, sem biblioteca de UI |
| Tema | Segue o sistema por padrão; alternável e preferência salva |
| Fonte | Figtree self-hosted (`src/assets/fonts`) |
| Ícones | Gerados de `app/static/icons` (`npm.cmd run icones`) |
| Login | Não existe; usuário único local |
| Presença | 3 estados: frequente, ausente, reposição |
| JSON | `snake_case` |
| CSRF | Cookie de sessão same-origin + cabeçalho `X-CSRF-Token` |
| URLs | React na raiz (`/`); interface Jinja removida |
| Build | Não versionado; gerado em `frontend/dist` |

## Como rodar

Desenvolvimento (dois processos):

```bat
python app\app.py
cd frontend
npm.cmd run dev
```

O Vite abre em `http://localhost:5173/` e repassa `/api` para o Flask em
`127.0.0.1:5000`.

Produção local (um processo):

```bat
cd frontend
npm.cmd run build
cd ..
python app\app.py
```

O Flask serve o build em `http://127.0.0.1:5000/`. O build **não** é
versionado; rode `npm.cmd run build` antes de iniciar sem o Vite.

## Situação

Todas as telas foram migradas: início/painel, alunos, cursos, matérias,
turmas, matrículas, chamadas (lista, lançamento e matriz de presenças),
relatórios, contato e importação. As rotas Jinja, os templates e o JavaScript
antigo foram removidos.

## Estrutura do front-end

```
frontend/
├── scripts/gerar-icones.mjs     # SVGs oficiais -> icones.tsx
├── src/
│   ├── app/providers.tsx        # TanStack Query + Toast
│   ├── components/base/         # Button, IconButton, Icon, Badge, Alert, Toast
│   ├── components/form/         # Field, Input, Select, Textarea, Checkbox, Radio, Toggle
│   ├── components/layout/       # AppShell, PageHeader, Card, EmptyState, DataTable,
│   │                            # Tabs, Modal, ConfirmDialog
│   ├── components/product/      # SearchBar, MonthYearFilter, RowActions, AttendanceCheckbox,
│   │                            # AttendanceMatrix, AttendanceForm, ProgressBar, ClassCard,
│   │                            # WhatsAppModal
│   ├── hooks/                   # useTheme, useApi, useTableFilter, useToast
│   ├── lib/api.ts               # fetch + CSRF + erros
│   ├── pages/                   # Inicio, DesignSystem, NaoEncontrada, Alunos, Cursos,
│   │                            # Materias, Turmas, Matriculas, Chamadas, Relatorios,
│   │                            # Contato, Importacao
│   ├── styles/                  # fonts, tokens, base
│   └── types/models.ts          # tipos do domínio
└── vite.config.ts               # base / + proxy para o Flask
```

Cada componente tem seu CSS Module ao lado e é reexportado pelo `index.ts`
da pasta.

## API

| Método | Rota | Retorno |
|---|---|---|
| GET | `/api/health` | `{ ok, versao }` |
| GET | `/api/csrf` | `{ csrf_token }` |
| GET | `/api/opcoes` | dias, meses, status e ano/mês atuais |
| GET | `/api/alunos?q=&status=` | lista de alunos (busca sem acento) |
| GET | `/api/alunos/<id>` | aluno ou 404 |
| POST | `/api/alunos` | cria aluno; aceita `turma_id` para matricular |
| PATCH | `/api/alunos/<id>` | atualiza os campos enviados |
| DELETE | `/api/alunos/<id>` | remove aluno e vínculos |
| GET | `/api/cursos` | lista de cursos, com nº de turmas |
| GET | `/api/cursos/<id>` | curso ou 404 |
| POST | `/api/cursos` | cria curso (com matéria Neutra) |
| PATCH | `/api/cursos/<id>` | atualiza os campos enviados |
| DELETE | `/api/cursos/<id>` | remove curso e vínculos |
| GET | `/api/materias?curso_id=` | lista de matérias do curso, com nº de chamadas |
| POST | `/api/materias` | cria matéria no curso |
| PATCH | `/api/materias/<id>` | renomeia matéria |
| DELETE | `/api/materias/<id>` | remove matéria sem chamadas |
| GET | `/api/turmas?ativa=1` | lista de turmas, com curso e nº de alunos |
| GET | `/api/turmas/<id>` | turma ou 404 |
| POST | `/api/turmas` | cria turma |
| PATCH | `/api/turmas/<id>` | atualiza os campos enviados |
| DELETE | `/api/turmas/<id>` | remove turma e vínculos |
| GET | `/api/matriculas?q=` | lista de matrículas (busca sem acento) |
| GET | `/api/matriculas/<id>` | matrícula ou 404 |
| POST | `/api/matriculas` | cria/reativa matrícula |
| PATCH | `/api/matriculas/<id>` | atualiza os campos enviados |
| DELETE | `/api/matriculas/<id>` | remove matrícula |
| GET | `/api/chamadas?turma_id=` | chamadas, mais recentes primeiro |
| GET | `/api/chamadas/<id>` | chamada ou 404 |
| GET | `/api/chamadas/turma/<id>?materia=` | matriz da turma (chamadas, alunos e frequência) |
| POST | `/api/chamadas` | cria chamada (presenças nascem como ausente) |
| PATCH | `/api/chamadas/<id>/presenca/<aluno_id>` | altera o estado de presença |
| PATCH | `/api/chamadas/<id>/materia/<materia_id>` | move a chamada de matéria |
| DELETE | `/api/chamadas/<id>` | remove chamada e presenças |
| GET | `/api/relatorios/indicadores` | alunos ativos e turmas ativas |
| GET | `/api/relatorios/frequencia?turma_id=` | frequência por turma |
| GET | `/api/relatorios/mensal?ano=&mes=` | resumo mensal por turma |
| GET | `/api/relatorios/baixa-frequencia?ano=&mes=` | alunos abaixo de 50% |
| GET | `/api/relatorios/alunos-ausentes?limite=` | alunos com mais ausências |
| GET | `/api/relatorios/pdf?ano=&mes=` | relatório mensal em PDF |
| POST | `/api/importacao` | importa os dois `.xlsx` e substitui os dados |

As rotas de negócio chamam os mesmos serviços e validadores do Flask
(`services/validacao.py`, `services/alunos.py`, `services/turmas.py`,
`services/cursos.py`, `services/matriculas.py` e `services/chamadas.py`),
para não duplicar regra.

Regra preservada: ao trocar o curso de uma turma, as chamadas antigas migram
para a matéria "Neutra" do curso de destino. Se houver mais de uma chamada na
mesma data, a troca é recusada e o formulário mostra as datas conflitantes.
