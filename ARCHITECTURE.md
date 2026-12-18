# Arquitetura — Prisma

Este documento descreve a organização atual do sistema e os pontos preparados
para uma evolução multiusuário **futura**. A versão atual (2.2.0) continua
local, offline, monousuário e **sem login, cadastro ou permissões**.

## 1. Visão geral

O Prisma é uma aplicação web servida por um único processo Flask em
`http://127.0.0.1:5000`:

- o **Flask** expõe a API JSON em `/api` e serve o build estático do SPA na
  raiz e nas rotas do React Router;
- o **React** entrega a interface, o roteamento no cliente, o cache de
  consultas (TanStack Query) e os gráficos (ApexCharts);
- o **SQLite** guarda todos os dados em `data/sistema.db`;
- não há CDN, fonte externa, API de terceiros ou dependência de rede.

Fluxo básico de uma requisição:

```text
Navegador (React)
  → frontend/src/services/api.ts (fetch same-origin, CSRF e ApiError)
  → Flask: /api/* (backend/api)
  → regras de negócio (backend/services)
  → modelos SQLAlchemy (backend/models) → data/sistema.db
```

Escritas (`POST`, `PATCH`, `DELETE`) exigem o cabeçalho `X-CSRF-Token`
(ou campo `csrf_token`), validado por `backend/security/csrf.py`. A chave de
sessão fica em `data/secret_key` ou na variável `SISTEMA_SECRET_KEY`.

## 2. Estrutura de diretórios

```text
SistemaChamadas/
├── backend/                     # servidor Flask
│   ├── app.py                   # create_app(), registro da API, SPA e entrada
│   ├── config.py                # caminhos, banco, backups, logs e Config
│   ├── extensions.py            # instância SQLAlchemy
│   ├── migrations.py            # migrações idempotentes executadas no startup
│   ├── api/                     # blueprints JSON (camada HTTP fina)
│   ├── models/                  # modelos SQLAlchemy e regras de schema
│   ├── services/                # regras de negócio, relatórios, PDF, importação
│   ├── security/                # segurança HTTP (CSRF; futuro auth/authz)
│   └── static/fonts/            # fontes Lato embutidas no PDF
├── frontend/                    # SPA React + TypeScript + Vite
│   ├── src/
│   │   ├── app/                 # providers globais (Query + Toast)
│   │   ├── components/          # base, form, layout e product
│   │   ├── pages/               # telas por domínio
│   │   ├── hooks/               # tema, API, filtros e toast
│   │   ├── services/            # cliente HTTP e CSRF
│   │   ├── lib/                 # formatação e normalização
│   │   ├── styles/              # tokens, fontes e base
│   │   ├── assets/              # fontes Figtree e SVGs de origem dos ícones
│   │   └── types/               # tipos do domínio
│   ├── scripts/                 # gerador de ícones
│   └── dist/                    # build servido pelo Flask (fora do Git)
├── data/                        # banco SQLite e secret_key (fora do Git)
├── backups/                     # cópias do banco (fora do Git)
├── seed/                        # exportações .sql locais (fora do Git)
├── infrastructure/
│   ├── requirements.txt         # dependências Python
│   └── scripts/                 # .bat de operação e CLIs de banco/importação
├── docs/
│   ├── design-system.html       # documentação visual navegável
│   ├── modelo-banco-dados.puml  # diagrama do banco
│   ├── contexto.md              # resumo técnico para continuidade
│   ├── historico/               # análise pré-React e plano de migração
│   ├── prototipos/              # protótipo da tela de login (não integrado)
│   ├── referencias/feather/     # coleção original de ícones
│   └── img/                     # imagens do README
├── ARCHITECTURE.md
├── CHANGELOG.md
└── README.md
```

## 3. Responsabilidades por camada

### Backend

| Módulo | Responsabilidade | Não deve conter |
|:--|:--|:--|
| `backend/app.py` | Fábrica da aplicação, registro de blueprints, hook CSRF, serving do SPA e entrada `python backend\app.py` | Regras de negócio ou SQL de migração |
| `backend/api/` | Rotas `/api`, parsing/validação de entrada e serialização JSON | Regra de negócio duplicada (delega aos services) |
| `backend/services/` | Regras de frequência, chamadas, matrículas, cursos/matérias, relatórios, PDF, importação e mensagens | Detalhes de HTTP, sessão ou renderização de página |
| `backend/models/` | Mapeamento ORM, relacionamentos, constraints e tabelas | Regras de fluxo ou chamadas HTTP |
| `backend/migrations.py` | Migrações idempotentes de compatibilidade no startup | Lógica de negócio nova |
| `backend/security/` | Proteção CSRF e fronteira para futura autenticação/autorização | Regras de domínio |
| `backend/config.py` | Caminhos globais, banco, backups, logs e classe `Config` | Preferências por usuário |

O entrypoint `backend/app.py` adiciona a própria pasta ao `sys.path` para que
os imports internos (`from config import ...`, `from services...`,
`from security...`) funcionem tanto pelo Python instalado quanto pelo Python
portátil do pendrive.

### Frontend

- `src/services/api.ts` centraliza `fetch`, token CSRF, `ApiError` e opções de
  requisição; nenhuma página chama `fetch` diretamente;
- `src/hooks/useApi.ts` integra o cliente ao TanStack Query;
- `src/components/` contém componentes reutilizáveis divididos em `base`,
  `form`, `layout` e `product`; cada pasta tem seu `index.ts` de reexportação;
- `src/pages/` concentra as telas por domínio (`Alunos`, `Cursos`, `Turmas`,
  `Matriculas`, `Chamadas`, `Relatorios`, `Contato`, `Importacao`, `Inicio`,
  `DesignSystem` e `NaoEncontrada`);
- `src/lib/` guarda utilitários puros de formatação e busca;
- `src/styles/tokens.css` define os temas claro/escuro e `src/assets/`
  armazena fontes e os SVGs de origem dos ícones;
- `frontend/scripts/gerar-icones.mjs` lê `frontend/src/assets/icons/*.svg` e
  gera `frontend/src/components/base/icones.tsx` (`npm.cmd run icones`).

### Dados, persistência e operação

- Banco padrão: `data/sistema.db` (SQLite). `backend/config.py` também aceita
  `SISTEMA_DATABASE_PATH` para apontar outra base (isolamento em testes ou
  futuras instâncias), sem alterar o comportamento padrão;
- `data/secret_key` guarda a chave de sessão local; tanto `data/` quanto
  `backups/` são ignorados pelo Git;
- `backend/migrations.py` executa, em ordem, migrações idempotentes para
  colunas de telefone, matérias, estado de transferência/reposição e backfill
  de presenças;
- `infrastructure/scripts/backup.bat` copia o banco para `backups/`;
- `infrastructure/scripts/seed_banco.py` exporta/restaura `.sql` em `seed/`;
- `infrastructure/scripts/importar_excel.py` e a tela `/importacao` usam o
  mesmo serviço `backend/services/importacao_excel.py`, que substitui os
  dados em um único commit após gerar backup automático;
- `infrastructure/scripts/gerenciar_dados_teste.py` popula, limpa ou resume
  dados fictícios;
- `infrastructure/scripts/iniciar.bat` é o lançador do pendrive (Python
  portátil ao lado da pasta do sistema); `iniciar_debug.bat` é o atalho de
  desenvolvimento no PC.

## 4. Invariantes que devem ser preservados

- Uma chamada é única por turma, data e matéria; uma presença é única por
  chamada e aluno;
- frequência = `(frequente + reposicao) / (total exceto transferencia)`;
  `transferencia` não conta como presença nem como falta;
- `reposicao_pendente` só pode ser verdadeiro quando o estado é
  `transferencia`;
- ao trocar o curso de uma turma, chamadas antigas migram para a matéria
  `Neutra` do curso de destino (ou a troca é recusada em caso de conflito de
  datas);
- `MensagemEnviada` guarda snapshot e `chave_evento` idempotente, e não é
  apagada ao excluir aluno nem na importação;
- o SPA e a API não dependem de internet, CDN ou fontes externas.

## 5. Preparação para multiusuário (somente estrutura)

**Nada de autenticação, cadastro de usuários ou autorização foi implementado
nesta versão.** O que já existe para facilitar a evolução:

1. **Fronteiras de responsabilidade**: rotas HTTP (`api/`), regras de negócio
   (`services/`), persistência (`models/`) e segurança (`security/`) estão
   separadas. Autorização futura deve entrar em `security/`/`api/` antes dos
   serviços, e não misturada às regras de frequência.
2. **Relações e integridade no schema**: as tabelas de domínio já usam chaves
   primárias inteiras e FKs (`cursos`, `turmas`, `alunos`, `matriculas`,
   `materias`, `chamadas`, `presencas`, `mensagens_enviadas`, `contatos`), o
   que permite acrescentar vínculos de posse sem reescrever o modelo.
3. **Configuração global x preferência local**: o servidor usa `Config` e
   variáveis de ambiente (`SISTEMA_SECRET_KEY`, `SISTEMA_DEBUG`,
   `SISTEMA_DATABASE_PATH`); o tema da interface fica em `localStorage`
   (`sistema-tema`). Preferências por usuário deverão ficar em uma camada
   própria, não em `Config`.
4. **Isolamento de dados opcional**: `SISTEMA_DATABASE_PATH` já permite
   separar bases por instância sem duplicar código; para múltiplos usuários
   no mesmo servidor, a estratégia recomendada é escopo por proprietário
   (`usuario_id`) filtrado nos serviços, ou uma base por instância, decisão a
   tomar antes de implementar.

### Roteiro sugerido para a futura migração (não implementar agora)

1. **Definir o modelo de tenancy**: usuários compartilham o mesmo banco com
   escopo por dono/organização, ou cada instância tem seu próprio banco?
   Registrar a decisão em ADR/documentação.
2. **Identidade e sessão**: criar modelo de usuário e endpoints de
   login/logout/sessão em `backend/security/` (ou `backend/auth/`), usando
   hash de senha adequado; o protótipo visual está em
   `docs/prototipos/tela-login/` e **não** faz parte do SPA atual.
3. **Autorização**: definir papéis/permissões (por exemplo, professor,
   coordenação, administrador) e aplicar a checagem em dependência/hook
   central antes das rotas ou no início dos serviços; a UI apenas reflete a
   permissão, nunca é a única barreira.
4. **Posse dos registros**: adicionar coluna anulável `usuario_id`/
   `organizacao_id` nas entidades raiz e tabelas dependentes necessárias via
   migração compatível, preenchendo os registros existentes com o usuário
   inicial; ajustar consultas, unicidades (por exemplo, nome de curso por
   dono) e relatórios/importação para filtrar pelo escopo.
5. **Configuração em dois níveis**: manter `Config`/ambiente para o servidor
   (porta, banco, chave, backups) e criar preferências por usuário no banco
   ou no perfil; não reaproveitar `localStorage` como fonte de verdade de
   permissão.
6. **Dados sensíveis**: revisar exportações, backups e importação para o
   escopo de cada usuário/organização; manter `MensagemEnviada` com snapshot
   para preservar histórico mesmo após exclusões.
7. **Testes**: antes de liberar, validar isolamento entre usuários em todas as
   rotas, CSRF/sessão, limites de permissão, importação/backup e migração de
   dados existentes.

Essa evolução deve preservar as regras de negócio atuais, o modo offline local
e a possibilidade de rodar do pendrive sem autenticação quando configurado
como instância monousuária.

## 6. Documentação relacionada

- [README.md](README.md) — uso, telas, regras e operação;
- [docs/contexto.md](docs/contexto.md) — resumo técnico detalhado para
  continuidade;
- [docs/modelo-banco-dados.puml](docs/modelo-banco-dados.puml) — diagrama de
  dados atual;
- [docs/design-system.html](docs/design-system.html) — tokens e componentes;
- [docs/historico/](docs/historico/) — registros da arquitetura pré-React e da
  migração do front-end;
- [CHANGELOG.md](CHANGELOG.md) — histórico de versões.
