<div align="center">

<img src="docs/img/marca.svg" width="76" alt="Marca do Prisma" />

# Prisma

**Chamada, frequência e contato com alunos — local, offline e sem login.**

[![Versão](https://img.shields.io/badge/vers%C3%A3o-2.2.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Python](https://img.shields.io/badge/Python-3.12-3776ab?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?style=flat-square&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003b57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
![Offline](https://img.shields.io/badge/100%25-offline-16a34a?style=flat-square)

<a href="docs/img/painel.png"><img src="docs/img/hero.png" width="100%" alt="Painel do Prisma aberto no navegador, com indicadores do mês, gráfico de frequência por turma e rosca de situação dos alunos" /></a>

<sub>Interface real em 1440 × 900 · banco fictício usado apenas na documentação</sub>

</div>

---

## Sobre o projeto

O **Prisma** foi feito para o dia a dia de quem dá aula: lançar
presenças, acompanhar a frequência de cada turma e entrar em contato com quem
está faltando — tudo em um único programa, **sem nuvem, sem login e sem
internet**.

O Flask serve uma API JSON local e o React entrega a interface no navegador.
O banco fica em um arquivo SQLite dentro da própria pasta do projeto, fácil de
copiar e fazer backup. O sistema pode rodar direto de um pendrive.

```text
http://127.0.0.1:5000
```

| 🗓️ **Chamada em quatro estados** | 📊 **Frequência sem conta de cabeça** | 💬 **Contato com texto pronto** |
|:--|:--|:--|
| Frequente, ausente, reposição e transferência. Em chamadas já lançadas, o botão direito altera o estado e a situação da reposição; no lançamento, o clique marca e desmarca. | Painel, relatórios e totais por aluno recalculados na hora, sempre com uma casa decimal. Transferência não conta como presença nem como falta. | A lista de contatos separa uma, duas e três ou mais faltas consecutivas e abre o WhatsApp com a mensagem da situação. |
| 🧩 **Matriz por matéria** | 📄 **PDF do mês** | 🔌 **100% offline** |
| Nomes fixos à esquerda, datas no topo, aula transferível entre matérias. | Resumo geral, meta de presença, coordenação e detalhamento por turma. | Sem CDN, sem fonte externa e sem API de terceiros. Roda de um pendrive. |

### O fluxo de um dia de aula

1. **Lançar** a chamada da turma (matéria, data, conteúdo e observação);
2. **Ajustar** as presenças na matriz — as faltas já nascem marcadas;
3. **Acompanhar** o painel e os relatórios do mês;
4. **Contatar** quem ficou abaixo de 50% pelo botão de mensagem.

---

## 📸 Telas

### Chamadas

Histórico do que já foi lançado, com busca por data, turma ou matéria e atalho
para a nova chamada.

![Lista de chamadas](docs/img/chamadas.png)

### Matriz de presenças

A tela principal do sistema. Cada coluna é uma aula da matéria escolhida no
topo; cada linha, um aluno. O select **Mover…** transfere a chamada para outra
matéria (sem permitir duplicata turma/data/matéria) e a lixeira apaga a coluna
com confirmação.

![Matriz de presenças da turma QAMC170002 na matéria Excel](docs/img/matriz.png)

As duas últimas colunas mostram a sinalização de **coordenação** e a
**frequência total** do aluno no período. Ao lançar uma nova chamada, uma coluna
destacada aparece no final da matriz, com data, conteúdo, observação e os
checkboxes de presença para marcar e salvar tudo sem sair da tela.

<details>
<summary>Ver a matriz de perto</summary>

<br />

<img src="docs/img/componente-matriz.png" width="100%" alt="Detalhe da matriz: estados frequente, reposição e ausente, sinalização de coordenação e frequência total" />

</details>

### Relatórios

Frequência por turma, situação das turmas, alunos com mais ausências e alunos
abaixo de 50% — com filtro de mês/ano e exportação do mês em **PDF**. Também
exporta o **relatório de mensagens enviadas** em Excel (`.xlsx`), com data,
aluno, turma, contato utilizado e mensagem efetivamente enviada.

![Relatórios do mês](docs/img/relatorios.png)

### Contato

Somente alunos **ativos** e **sem flag de coordenação**, separados em três
áreas independentes pela quantidade de faltas consecutivas: **uma falta**,
**duas faltas** e **faltas frequentes** (3 ou mais). O botão de mensagem monta
o texto da situação com nome, mês, presenças, faltas e sugestão de reposição,
permite ajustar antes do envio e registra o contato no histórico quando o
WhatsApp é aberto.

![Baixa frequência no mês](docs/img/contato.png)

### Alunos

Cadastro com três telefones (telefone, celular e comercial), responsável,
situação e a marcação de acompanhamento pela coordenação.

![Lista de alunos](docs/img/alunos.png)

### Formulários

**Novo aluno** — cadastro com os três telefones, responsável, situação e a opção
de já matricular o aluno em uma turma.

![Formulário de novo aluno](docs/img/aluno-novo.png)

**Nova chamada** — escolha turma e matéria; a aula é lançada na própria matriz,
em uma coluna destacada no final da tabela, com data, conteúdo, observação e
marcação de presença por clique. As presenças não marcadas nascem como ausentes.

**Curso** — nome, descrição e matérias são editados juntos na mesma tela; é
possível adicionar, renomear ou remover matérias sem chamadas lançadas.

![Formulário de nova chamada](docs/img/chamada-nova.png)

### Tema escuro

A mesma interface com contraste próprio, inclusive nos gráficos. A preferência
fica salva no navegador.

![Painel no tema escuro](docs/img/painel-escuro.png)

---

## 🧩 Componentes

Pequenos recortes da interface, para mostrar os detalhes que fazem diferença no
uso diário.

**Indicadores do mês** — quatro cartões que resumem o período e apontam quantos
alunos precisam de atenção.

<img src="docs/img/componente-indicadores.png" width="100%" alt="Cartões de indicadores: alunos ativos, turmas ativas, alunos frequentes no mês e abaixo de 50%" />

**Gráficos** — barras para a frequência por turma e rosca para a situação dos
alunos, desenhados com ApexCharts e cores dos tokens do tema.

<img src="docs/img/componente-graficos.png" width="100%" alt="Gráfico de barras da frequência por turma e rosca da situação dos alunos" />

<p align="center">
  <img src="docs/img/componente-whatsapp.png" width="520" alt="Modal de mensagem com prévia do texto e links para abrir no WhatsApp" />
</p>

**Mensagem para a família** — prévia do texto, um atalho `wa.me` por número
válido (aluno e responsável) e botão para copiar a mensagem. O sistema nunca
envia nada sozinho.

---

## 🏗️ Arquitetura

Três camadas, um processo e nenhuma dependência de rede.

<img src="docs/img/arquitetura.svg" width="100%" alt="Diagrama: SPA React no navegador, API Flask no servidor e banco SQLite, com arquivos de backup e exportação" />

| Camada | O que faz | Onde fica |
|:--|:--|:--|
| **Navegador** | SPA em React com rotas no cliente, cache de consultas e gráficos | `frontend/src` |
| **Servidor** | API JSON em `/api`, regras de frequência, PDF e importação | `backend/api`, `backend/services` |
| **Dados** | Um único arquivo SQLite, criado e migrado no startup | `data/sistema.db` |
| **Arquivos** | Backups automáticos, `.sql` portátil e PDF sob demanda | `backups/`, `seed/` |

Toda escrita (POST/PATCH/DELETE) exige o cabeçalho `X-CSRF-Token`; a chave de
sessão fica em `data/secret_key`.

Para a organização detalhada das camadas, decisões internas e pontos de
evolução multiusuário, veja [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 🗃️ Modelo de dados

Oito tabelas no mesmo arquivo SQLite. `Presenca` é a única que guarda o estado
de cada aluno em cada chamada.

<img src="docs/img/modelo-dados.svg" width="100%" alt="Diagrama de dados: Curso, Turma, Matrícula, Aluno, Matéria, Chamada e Presença" />

- Uma **chamada** é única por turma, data e matéria;
- Uma **presença** é única por chamada e aluno;
- Trocar o curso de uma turma migra as chamadas antigas para a matéria
  **Neutra** do curso de destino (ou recusa a troca se houver conflito de datas);
- A tabela `contatos` existe no banco, mas ainda não tem interface.

---

## 📐 Regras de frequência

```text
frequência = (frequente + reposição) / total de presenças
total de presenças = registros exceto transferência
```

| Estado | Cor | Conta como presença? | Quando usar |
|:--|:--|:--:|:--|
| `frequente` | 🟢 verde | **sim** | presença na aula |
| `reposicao` | 🟡 amarelo | **sim** | falta reposta depois da chamada |
| `ausente` | 🔴 vermelho | **não** | falta |
| `transferencia` | 🔵 azul `⇄` | **neutro** | conteúdo transferido para outra aula/turma |

- Um aluno é **frequente no mês** com **50% ou mais** (50% exato conta como
  frequente);
- **Transferência** não entra no denominador nem nas contagens de faltas e não
  gera mensagem automática de ausência. Ela tem uma **situação da reposição**
  separada do estado de frequência: **dispensada** ou **pendente** (indicada
  por um ponto no canto da célula). Ao registrar a reposição do conteúdo
  transferido, o estado passa a `reposicao` e a origem fica preservada em
  `presencas.observacao`, sem alterar outras chamadas;
- Na tela de contato, as faltas consecutivas são a sequência de `ausente` no
  fim do histórico cronológico do aluno até o mês selecionado (uma
  transferência quebra a sequência);
- Reposição só existe **depois** da chamada lançada — no lançamento, todas as
  presenças nascem ausentes;
- Percentuais sempre com no máximo **1 casa decimal**;
- Não há regras de aprovação, reprovação ou limite de faltas (decisão de
  projeto).

---

## 🔌 API

Prefixo `/api`. As rotas chamam os serviços do Flask para não duplicar regra de
negócio.

| Recurso | Rotas principais |
|:--|:--|
| Saúde e CSRF | `GET /api/health` · `GET /api/csrf` · `GET /api/opcoes` |
| Alunos | `GET/POST /api/alunos` · `GET/PATCH/DELETE /api/alunos/<id>` |
| Cursos e matérias | `GET/POST /api/cursos` · `GET/PATCH/DELETE /api/cursos/<id>` (o PATCH aceita `materias`) · `GET/POST/PATCH/DELETE /api/materias` |
| Turmas | `GET/POST /api/turmas` · `GET/PATCH/DELETE /api/turmas/<id>` |
| Matrículas | `GET/POST /api/matriculas` · `GET/PATCH/DELETE /api/matriculas/<id>` |
| Chamadas | `GET/POST /api/chamadas` · `GET /api/chamadas/turma/<id>?materia=` |
| Presenças | `PATCH /api/chamadas/<id>/presenca/<aluno_id>` · `PATCH /api/chamadas/<id>/materia/<materia_id>` |
| Relatórios | `GET /api/relatorios/mensal` · `baixa-frequencia` · `contato` · `alunos-ausentes` · `pdf` |
| Mensagens enviadas | `POST /api/relatorios/mensagens-enviadas` · `GET /api/relatorios/mensagens-enviadas/excel` |
| Importação | `POST /api/importacao` |

---

## 🧰 Tecnologias

| Camada | Tecnologias |
|:--|:--|
| Servidor | Python 3.12, Flask 3.1, Flask-SQLAlchemy 3.1, SQLite |
| Front-end | React 19, TypeScript, Vite 8, React Router 7, TanStack Query 5 |
| Gráficos | ApexCharts (licença comunitária gratuita), empacotado localmente |
| Estilo | CSS Modules + tokens em CSS variables, Figtree self-hosted, ícones Feather |
| Relatórios | ReportLab (PDF com fontes Lato) e openpyxl (planilhas) |

> Tudo é servido do próprio computador: **nenhum CDN, fonte externa ou API de
> terceiros**. O build do React já inclui o ApexCharts e as fontes.

---

## 🚀 Como rodar

### No computador

**Pré-requisitos:** Python 3 no comando `python` e Node.js (só para gerar o
build do React).

```bat
python -m pip install -r infrastructure\requirements.txt
cd frontend
npm.cmd install
npm.cmd run build
cd ..
python backend\app.py
```

Abra `http://127.0.0.1:5000`. Também funciona com `infrastructure\scripts\iniciar_debug.bat`.

> No Windows, use `npm.cmd` / `npx.cmd` (o `npm.ps1` é bloqueado pela política
> de scripts). O build em `frontend/dist/` **não é versionado** e precisa ser
> refeito sempre que o front-end mudar.

Para desenvolver o front-end, rode o Flask e o Vite em terminais separados:

```bat
python backend\app.py
cd frontend
npm.cmd run dev
```

O Vite atende `http://localhost:5173/` e repassa `/api` para o Flask.

### No pendrive

O Python portátil fica **fora** da pasta do sistema:

```text
E:\
├── Python\
│   └── python.exe
└── SistemaChamadas\
    ├── backend\
    ├── frontend\dist\      ← build gerado no PC
    ├── data\
    ├── backups\
    └── infrastructure\
        ├── requirements.txt
        └── scripts\
            ├── iniciar.bat
            ├── iniciar_debug.bat
            └── backup.bat
```

Insira o pendrive e dê dois cliques em `infrastructure\scripts\iniciar.bat`: o
script localiza o Python na pasta acima da pasta do sistema, sobe o servidor em
primeiro plano e abre o navegador. A letra da unidade não importa.

> `infrastructure\scripts\iniciar.bat` não funciona no PC sem o Python portátil ao lado — nele, use
> `infrastructure\scripts\iniciar_debug.bat`. Se o Python não for encontrado, o
> script avisa.

---

## 💾 Banco, backup e importação

O banco é único e fica em `data/sistema.db`. Ele é criado na primeira execução
e migrado sozinho ao iniciar (telefones, matérias e estrutura de chamadas).

```bat
infrastructure\scripts\backup.bat
:: backups\sistema_AAAA-MM-DD_HHMMSS.db

python infrastructure\scripts\seed_banco.py exportar            :: gera seed\projeto_*.sql
python infrastructure\scripts\seed_banco.py restaurar seed\projeto_atual.sql
python infrastructure\scripts\seed_banco.py resumo              :: contagem por tabela
```

**Importação de planilhas** pela tela `/importacao` (ou pelo terminal com
`python infrastructure\scripts\importar_excel.py`): envia o cadastro e as chamadas em `.xlsx`,
substitui todos os dados em um único commit e gera backup automático em
`backups/` antes de apagar.

![Tela de importação de planilhas](docs/img/importacao.png)

> As capturas deste README foram feitas com um banco **fictício**, gerado apenas
> para a documentação. Os nomes, telefones e frequências não são reais.

---

## 🎨 Design system

Os mesmos tokens alimentam os temas claro e escuro:

<img src="docs/img/tokens.png" width="100%" alt="Paleta de tokens: marca, informação, sucesso, atenção, erro, textos e superfícies" />

- Tokens em `frontend/src/styles/tokens.css`; tema aplicado antes da primeira
  pintura e salvo em `localStorage` (`sistema-tema`);
- **Figtree** self-hosted, ícones **Feather** gerados a partir de
  `frontend/src/assets/icons` (`npm.cmd run icones`);
- Componentes próprios e acessíveis (labels, foco visível, `aria-*`),
  responsivos;
- Documentação navegável em `/design-system` e em `docs/design-system.html`.

---

## 🗂️ Estrutura do projeto

<details>
<summary>Ver a árvore de pastas</summary>

<br />

```text
SistemaChamadas/
├── backend/
│   ├── app.py            → create_app(), API, SPA e CSRF
│   ├── config.py         → caminhos relativos, banco, backups e logs
│   ├── extensions.py     → SQLAlchemy
│   ├── migrations.py     → migrações idempotentes do startup
│   ├── api/              → rotas JSON usadas pelo React
│   ├── models/           → Curso, Turma, Aluno, Matrícula, Chamada,
│   │                        Presença, Matéria, Contato e MensagemEnviada
│   ├── services/         → frequência, estatísticas, matérias, PDF,
│   │                        importação e WhatsApp
│   ├── security/         → proteção CSRF (base para futura autenticação)
│   └── static/fonts/     → fontes Lato usadas no PDF
├── frontend/
│   ├── src/              → páginas, componentes, hooks, serviços, estilos,
│   │                        tipos e assets
│   ├── scripts/          → gerador de ícones a partir dos SVGs
│   └── dist/             → build servido pelo Flask (fora do Git)
├── infrastructure/
│   ├── requirements.txt  → dependências Python
│   └── scripts/          → iniciar.bat, iniciar_debug.bat, backup.bat,
│                            seed_banco.py, importar_excel.py e
│                            gerenciar_dados_teste.py
├── docs/                 → design system, contexto, histórico, protótipos,
│                            referências e imagens do README
├── data/                 → banco SQLite e secret_key (fora do Git)
├── backups/              → cópias do banco (fora do Git)
├── seed/                 → exportações .sql (fora do Git)
├── ARCHITECTURE.md       → camadas, decisões e preparação multiusuário
└── CHANGELOG.md
```

</details>

---

## ✅ Testes manuais rápidos

1. Gere o build e inicie com `python backend\app.py`;
2. Crie curso, turma e alunos (com os três telefones);
3. Em **Cursos → Editar**, confira a ordem canônica das matérias, adicione ou
   renomeie matérias e crie um curso novo (ele nasce só com a matéria
   **Neutra**);
4. Matricule alunos e teste a busca em **Matrículas**;
5. Em **Chamadas**, abra uma turma e clique em **Nova chamada**: a coluna
   destacada no final da matriz recebe data, conteúdo, observação e presenças;
6. Altere presenças na matriz, teste o botão direito, o **Mover…** e a lixeira;
7. Confira o **Painel**, a tela **Contato** (modal de WhatsApp) e o PDF em
   **Relatórios**;
8. Teste `infrastructure\scripts\backup.bat` e a importação em **Importação**.

Para testar sem dados reais, rode `python infrastructure\scripts\gerenciar_dados_teste.py` (popular,
resetar, resetar+popular ou resumo).

---

## 🗓️ Versionamento

O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

- **2.2.0** — nova chamada lançada inline na matriz, com coluna destacada e
  presenças marcadas por clique, e edição das matérias unificada na tela do
  curso;
- **2.1.0** — estado de transferência com situação de reposição separada,
  menu lateral fixo com rolagem independente e diálogos com rolagem própria;
- **2.0.0** — interface em React, tema azul, gráficos com ApexCharts e
  documentação renovada;
- **1.0.0** — primeira versão estável: cadastros, chamadas, relatórios em PDF e
  importação de planilhas.

---

<div align="center">

**Prisma** · feito para rodar offline, direto do pendrive.

</div>
