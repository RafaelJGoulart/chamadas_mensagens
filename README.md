# Sistema de Chamadas

Sistema local para controle de chamadas e frequência de turmas de Informática.

Sem login, sem nuvem, sem internet: tudo roda no computador em
`http://127.0.0.1:5000`.

---

## Funcionalidades

- Cadastro de cursos, turmas, alunos e matrículas;
- **Matérias por curso** (em Cursos → "Matérias" ou na tela de editar curso):
  cada curso administra a própria lista. O curso "Informatica" já nasce com as
  12 matérias padrão (Windows, Illustrator, Photoshop, Word, Lógica de
  Programação, Scratch, HTML, Powerpoint, Express, XD, Dreamweaver e Excel);
  cursos criados pelo usuário vêm só com a **"Neutra"**. As matérias aparecem
  sempre na ordem canônica e a "Neutra" por último;
- **Matriz de chamadas por matéria**: o seletor em pills no topo escolhe qual
  matéria é exibida (cada coluna é uma chamada daquela matéria);
- **Mover aula entre matérias**: menu "Mover…" no topo de cada coluna transfere
  a chamada para outra matéria (bloqueia duplicata turma/data/matéria);
- O cadastro do aluno já pode matriculá-lo numa turma (com ausência
  automática nas chamadas anteriores daquela turma);
- Cada aluno tem **3 telefones**: telefone, celular e comercial (+ nome do responsável);
- **Matriz de chamadas por turma**: nomes na 1ª coluna (fixa) e dias nas colunas
  seguintes, em ordem cronológica;
- Três estados de frequência por aula, escolhidos no seletor de cada célula:
  - **ausente** — falta (vermelho);
  - **frequente** — presença (verde);
  - **reposicao** — presença reposta (amarelo);
- Últimas colunas da matriz: sinalização de coordenação e frequência total do aluno;
- **Lançamento pela tela de chamadas**: escolha da turma, matéria, data, conteúdo
  e observação; as presenças nascem como ausentes e são ajustadas na matriz;
- Cálculo de frequência reutilizável:
  `frequência = (frequente + reposicao) / total de presenças`;
- Dashboard mensal com indicadores, resumo por turma e chamadas recentes,
  calculados dos dados reais do banco;
- Aba **Contato**: alunos ativos, sem flag de coordenação e com frequência
  **abaixo de 50% no mês**; botão Mensagem abre modal com um link **wa.me**
  por número válido (telefone → celular → comercial), com mensagem pronta;
- Barras de pesquisa aproximada (ignora acento/maiúsculas) em Alunos e Matrículas,
  com filtro instantâneo na tela;
- **Relatório em PDF** (botão "Baixar PDF do mês" em Relatórios): mostra total de
  alunos, casos de coordenação, alunos frequentes/ausentes/sem dados no mês,
  a meta de presença (todos exceto coordenação) e o detalhamento por turma;
  fontes Lato (SIL OFL, uso comercial livre) embutidas em `app/static/fonts`;
- **Importação de planilhas pela tela** (`/importacao`): envia as duas
  planilhas (cadastro e chamadas) e substitui os dados do banco — com backup
  automático do banco atual em `backups/` antes de apagar;
- Aluno com sinalização para acompanhamento da coordenação (borda âmbar + badge).

### Regras principais

- Presenças válidas: **frequente** e **reposicao**; **ausente** não conta;
- Um aluno é **frequente no mês** com **50% ou mais** (50% exato = frequente);
- Unicidade: uma chamada por turma/data/matéria e uma presença por chamada/aluno
  (bancos antigos mantêm a regra anterior turma/data — ver `context.md`);
- Reposição só existe depois da chamada lançada (nunca no lançamento);
- Sem regras de aprovação, reprovação ou limite de faltas (decisão de projeto);
- Percentuais sempre exibidos com no máximo 1 casa decimal.

---

## Como executar — no computador

### Pré-requisitos

- Python 3 instalado e acessível pelo comando `python`;
- Node.js (para gerar o build do React).

### Instalar dependências

Execute uma vez:

```bat
python -m pip install -r requirements.txt
cd frontend
npm.cmd install
```

### Gerar o build do React

O build não é versionado. Gere-o sempre que o front-end mudar:

```bat
cd frontend
npm.cmd run build
cd ..
```

### Iniciar

Dê dois cliques em:

```text
iniciar_debug.bat
```

ou execute no terminal:

```bat
python app\app.py
```

Depois abra `http://127.0.0.1:5000`. A janela fica aberta com os logs
enquanto o sistema roda (feche com `CTRL+C`).

### Desenvolvimento do front-end

Em um terminal, rode o Flask; em outro, o Vite:

```bat
python app\app.py
cd frontend
npm.cmd run dev
```

O Vite abre em `http://localhost:5173/` e repassa `/api` para o Flask.

---

## Como executar — no pendrive

No pendrive, o Python fica **fora** da pasta do sistema, em `Python\python.exe`.

### Estrutura esperada

```text
E:\
├── Python\
│   └── python.exe
│
└── SistemaChamadas\
    ├── app\
    ├── frontend\
    │   └── dist\         ← build do React (gerado no PC)
    ├── data\
    ├── backups\
    ├── logs\
    ├── iniciar.bat
    ├── iniciar_debug.bat
    ├── backup.bat
    ├── requirements.txt
    └── README.md
```

> Antes de copiar para o pendrive, rode `npm.cmd run build` dentro de
> `frontend\` no PC. O `iniciar.bat` avisa se a pasta `frontend\dist\` não
> estiver junto.

> A letra da unidade não importa (`E:`, `F:`, etc.). O `iniciar.bat` localiza o
> Python portátil subindo um nível a partir da própria pasta, sem usar letra
> fixa. Ele roda o servidor em primeiro plano (a janela fica aberta) e abre
> o navegador após 3 segundos.

### Iniciar

Insira o pendrive e dê dois cliques em `iniciar.bat`.

> `iniciar.bat` NÃO funciona no PC sem Python portátil ao lado — nele, use
> `iniciar_debug.bat`. Se o Python portátil não for encontrado, mensagem clara
> é exibida.

---

## Banco de dados

O banco SQLite é único e fica em:

```text
data\sistema.db
```

Todos os módulos usam o mesmo arquivo. O banco é criado automaticamente na
primeira execução, já com as colunas `telefone`, `celular` e `comercial` em
alunos e a estrutura de matérias em chamadas. Bancos antigos são **migrados
sozinhos** ao iniciar: cria `celular`/`comercial` (copiando o antigo
`telefone_responsavel`), adiciona `materia_id` e o índice por data em chamadas,
cria a matéria **"Neutra"** por curso (associando as chamadas antigas) e faz o
seed das 12 matérias padrão **somente** no curso "Informatica".

> Toda operação de escrita (POST/PATCH/DELETE) exige um token **CSRF** no
> cabeçalho `X-CSRF-Token`; a chave de sessão fica em `data/secret_key`.

### Backup

```bat
backup.bat
```

Os arquivos ficam em `backups\sistema_AAAA-MM-DD_HHMMSS.db`.

### Restauração

Pare o sistema e copie um arquivo de `backups\` por cima de `data\sistema.db`:

```bat
copy /y "backups\sistema_2026-09-14_123000.db" "data\sistema.db"
```

### Cópia de segurança em .sql (exportar/restaurar)

```bat
python seed_banco.py exportar              :: gera seed\projeto_AAAA-MM-DD_HHMMSS.sql + atualiza seed\projeto_atual.sql
python seed_banco.py restaurar seed\projeto_atual.sql   :: recria o banco (pede RESTAURAR; preserva o atual em backups\)
python seed_banco.py resumo                :: contagem de registros por tabela
```

Os `.sql` ficam **só no computador** (fora do Git pelo `.gitignore`) — servem
para levar o banco pronto a outra máquina: copie o `.sql`, rode `restaurar` lá.

---

## Estrutura do projeto

```text
SistemaChamadas/
├── app/
│   ├── app.py            → criação da aplicação, registro dos módulos, CSRF, migrações no startup
│   │                       (telefones, matérias, backfill de presenças)
│   ├── config.py         → caminhos relativos (Path), banco, backups, logs
│   ├── extensions.py     → instância do SQLAlchemy
│   ├── models/           → modelos do banco (Curso, Turma, Aluno, Matrícula, Chamada, Presenca,
│   │                       Materia, Contato)
│   ├── api/              → API JSON usada pelo React (alunos, cursos, matérias, turmas,
│   │                       matrículas, chamadas, relatórios, importação)
│   ├── services/         → frequência, estatísticas (+ WhatsApp), matérias (ordem canônica),
│   │                       relatório (dados + PDF), importação de planilhas
│   └── static/
│       ├── icons/        → 26 SVGs (Feather) usados na geração dos ícones do React
│       └── fonts/        → Lato TTF (Regular/Bold/Black) usadas no relatório PDF
├── frontend/             → SPA em React + TypeScript (Vite)
│   ├── src/              → páginas, componentes, hooks, estilos e tipos
│   ├── dist/             → build servido pelo Flask (não versionado)
│   └── package.json
├── data/                 → banco SQLite
├── backups/              → cópias do banco
├── logs/                 → reservado para logs
├── iniciar.bat           → pendrive (1º plano, abre navegador)
├── iniciar_debug.bat     → desenvolvimento no PC
├── backup.bat            → cópia do banco
├── gerenciar_dados_teste.py → popular/resetar/resumo do banco
├── importar_excel.py        → importa as planilhas de exportação (CLI; mesmo código da tela /importacao)
├── seed_banco.py            → exportar/restaurar/resumo do banco (.sql em seed/)
├── seed/                    → cópias .sql do banco (somente local, fora do Git)
├── Export_*.xlsx            → planilhas de exportação (fonte da importação, fora do Git)
├── feather/                 → coleção original de ícones (fonte dos 26 em static/icons)
├── requirements.txt
├── .gitignore               → data/, backups/, seed/*.sql, *.xlsx, logs/ e frontend/dist/ fora do Git
└── README.md
```

---

## Tecnologias

- Python, Flask, Flask-SQLAlchemy, SQLite
- React, TypeScript, Vite, React Router e TanStack Query
- ApexCharts (licença comunitária gratuita) para gráficos, empacotado localmente
- CSS Modules com tokens em CSS variables (tema claro/escuro)
- Ícones Feather gerados para componentes React


---

## Testes rápidos sugeridos

1. Gere o build (`cd frontend` → `npm.cmd run build`) e inicie com
   `iniciar_debug.bat` (ou `python app\app.py`);
2. Criar curso, turma e alunos (com os 3 telefones);
3. Em **Cursos** → "Matérias", adicionar matérias e ver a ordem canônica;
   criar um novo curso e conferir que ele nasce só com a "Neutra";
4. Matricular alunos (testar a busca em Matrículas);
5. Na turma, abrir **Chamadas** → **Nova chamada**: escolher a matéria,
   preencher data/conteúdo e salvar; ajustar as presenças na matriz;
6. Testar a troca entre frequente/ausente/reposição, a lixeira da coluna e
   o "Mover…" para transferir a chamada entre matérias;
7. Conferir o painel do mês, a tela **Contato** (botão Mensagem → WhatsApp)
   e o PDF em **Relatórios**;
8. Testar `backup.bat` e a importação em **Importação**.

---

## Dados de teste

```bat
python gerenciar_dados_teste.py
```

Menu interativo: popular (20 alunos com 3 perfis de telefone), resetar (pede
`RESETAR`, com backup automático), resetar+popular, resumo.

---

## Importação de dados reais (planilhas)

`openpyxl` está no `requirements.txt`.

Pela **tela do sistema** (`/importacao`): envie os dois arquivos e confirme —
o banco atual é copiado para `backups/` antes e depois os dados são
substituídos.

Pelo **terminal** (mesma lógica):

```bat
python importar_excel.py
```

Limpa o banco e importa as planilhas `Export_Alunos.xlsx` (cadastro) e
`Export_Chamadas.xlsx` (presenças do mês) que ficam na raiz. Também é possível
passar outros caminhos:

```bat
python importar_excel.py caminho\cadastro.xlsx caminho\chamadas.xlsx
```

Pela tela, não é preciso deixá-las na raiz.
Regras: turmas nomeadas pelo código oficial da coluna "Turma"; matrícula ativa
só com Status Contrato = "Ativo"; alunos não-ativos marcados como presentes na
planilha entram como **ausentes**; telefones limpos e priorizando o responsável.
Re-executável (sempre parte de um banco vazio).

> O banco em `data/sistema.db` começa vazio e é preenchido pela importação ou
> pelo cadastro manual. Se você já importou os dados reais, não rode
> `gerenciar_dados_teste.py` para não substituí-los.

---

## Manutenção / pendrive

- Não coloque o Python dentro de `SistemaChamadas` (fique fora, em `Python\`);
- Não use caminhos absolutos com letra fixa;
- Para atualizar o sistema, substitua apenas o conteúdo da pasta do projeto,
  preservando `data\` (banco) e `backups\`.
- O que vai para o GitHub: só o código. `data\`, `backups\`, `seed\*.sql`,
  `*.xlsx` e `logs\` ficam fora (ver `.gitignore`) — contêm dados dos alunos.
