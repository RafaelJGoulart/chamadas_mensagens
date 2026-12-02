# Migração do front-end para React

O Flask continua sendo o servidor e a fonte das regras de negócio. O React
assume as telas aos poucos; a interface Jinja continua funcionando até a tela
equivalente estar pronta.

## Decisões

| Tema | Decisão |
|---|---|
| Linguagem | TypeScript |
| Build | Vite + React + React Router + TanStack Query |
| Estilo | Tokens em CSS variables + CSS Modules, sem biblioteca de UI |
| Tema | Claro por padrão, alternável, preferência salva |
| Fonte | Figtree self-hosted (`src/assets/fonts`) |
| Ícones | Gerados de `app/static/icons` (`npm run icones`) |
| Login | Não existe; usuário único local |
| Presença | 3 estados: frequente, ausente, reposição |
| JSON | `snake_case` |
| CSRF | Cookie de sessão same-origin + cabeçalho `X-CSRF-Token` |
| URLs | SPA em `/app` durante a migração; Jinja na raiz |
| Build | Não versionado; gerado em `frontend/dist` |

## Como rodar

Desenvolvimento (dois processos):

```bat
python app\app.py
cd frontend
npm.cmd run dev
```

O Vite abre em `http://localhost:5173/app/` e repassa `/api` e
`/relatorio.pdf` para o Flask em `127.0.0.1:5000`.

Produção local (um processo):

```bat
cd frontend
npm.cmd run build
cd ..
python app\app.py
```

O Flask serve o build em `http://127.0.0.1:5000/app/` e a interface antiga na
raiz.

## Fases

| Fase | Entrega | Situação |
|---|---|---|
| 0 | Plano e decisões | concluída |
| 1 | Scaffold, tokens, tema, AppShell, componentes base, `/design-system`, API de saúde/CSRF | concluída |
| 2 | Biblioteca completa (formulários, tabelas, modais, produto) | concluída |
| 3 | API de alunos + tela piloto `/app/alunos` | concluída |
| 4 | Demais telas, uma por commit | em andamento (alunos, turmas e cursos concluídas) |
| 5 | React na raiz, remoção do Jinja e do JS antigo, README | pendente |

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
│   ├── components/product/      # SearchBar, MonthYearFilter, RowActions, AttendanceMenu,
│   │                            # AttendanceMatrix, AttendanceForm, ProgressBar, ClassCard,
│   │                            # WhatsAppModal
│   ├── hooks/                   # useTheme, useApi, useTableFilter, useToast
│   ├── lib/api.ts               # fetch + CSRF + erros
│   ├── pages/                   # Inicio, DesignSystem, NaoEncontrada, Alunos/, Turmas/, Cursos/
│   ├── styles/                  # fonts, tokens, base
│   └── types/models.ts          # tipos do domínio
└── vite.config.ts               # base /app + proxy para o Flask
```

Cada componente tem seu CSS Module ao lado e é reexportado pelo `index.ts`
da pasta.

## API atual

| Método | Rota | Retorno |
|---|---|---|
| GET | `/api/health` | `{ ok, versao }` |
| GET | `/api/csrf` | `{ csrf_token }` |
| GET | `/api/opcoes` | dias, meses, status e ano/mês atuais |
| GET | `/api/alunos?q=` | lista de alunos (busca sem acento) |
| GET | `/api/alunos/<id>` | aluno ou 404 |
| POST | `/api/alunos` | cria aluno; aceita `turma_id` para matricular |
| PATCH | `/api/alunos/<id>` | atualiza os campos enviados |
| DELETE | `/api/alunos/<id>` | remove aluno e vínculos |
| GET | `/api/cursos` | lista de cursos, com nº de turmas |
| GET | `/api/cursos/<id>` | curso ou 404 |
| POST | `/api/cursos` | cria curso (com matéria Neutra) |
| PATCH | `/api/cursos/<id>` | atualiza os campos enviados |
| DELETE | `/api/cursos/<id>` | remove curso e vínculos |
| GET | `/api/turmas?ativa=1` | lista de turmas, com curso e nº de alunos |
| GET | `/api/turmas/<id>` | turma ou 404 |
| POST | `/api/turmas` | cria turma |
| PATCH | `/api/turmas/<id>` | atualiza os campos enviados |
| DELETE | `/api/turmas/<id>` | remove turma e vínculos |

As rotas de negócio chamam os mesmos serviços e validadores das rotas Jinja
(`services/validacao.py`, `services/alunos.py`, `services/turmas.py` e
`services/cursos.py`), para não duplicar regra.

Regra preservada: ao trocar o curso de uma turma, as chamadas antigas migram
para a matéria "Neutra" do curso de destino. Se houver mais de uma chamada na
mesma data, a troca é recusada e o formulário mostra as datas conflitantes.
