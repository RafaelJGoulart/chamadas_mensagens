import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "../components/base/Alert";
import { Badge } from "../components/base/Badge";
import { Button } from "../components/base/Button";
import { Icon } from "../components/base/Icon";
import type { NomeIcone } from "../components/base/icones";
import { Checkbox } from "../components/form/Checkbox";
import { Field } from "../components/form/Field";
import { Input } from "../components/form/Input";
import { Radio } from "../components/form/Radio";
import { Select } from "../components/form/Select";
import { Textarea } from "../components/form/Textarea";
import { Toggle } from "../components/form/Toggle";
import { Card } from "../components/layout/Card";
import { ConfirmDialog } from "../components/layout/ConfirmDialog";
import { DataTable } from "../components/layout/DataTable";
import { EmptyState } from "../components/layout/EmptyState";
import { Modal } from "../components/layout/Modal";
import { PageHeader } from "../components/layout/PageHeader";
import { Tabs } from "../components/layout/Tabs";
import { AttendanceForm } from "../components/product/AttendanceForm";
import { AttendanceMatrix } from "../components/product/AttendanceMatrix";
import { AttendanceCheckbox } from "../components/product/AttendanceCheckbox";
import { ClassCard } from "../components/product/ClassCard";
import { Grafico, coresDoGrafico } from "../components/product/Grafico";
import { MonthYearFilter } from "../components/product/MonthYearFilter";
import { RowActions } from "../components/product/RowActions";
import { SearchBar } from "../components/product/SearchBar";
import { WhatsAppModal } from "../components/product/WhatsAppModal";
import { useTableFilter } from "../hooks/useTableFilter";
import { useTemaAtual } from "../hooks/useTemaAtual";
import { useToast } from "../hooks/useToast";
import type {
  AlunoResumo,
  ChamadaResumo,
  EstadoPresenca,
  LinhaMatriz,
} from "../types/models";
import styles from "./DesignSystem.module.css";

const CORES = [
  ["--brand", "Marca"],
  ["--brand-soft", "Marca suave"],
  ["--ok", "Sucesso"],
  ["--warn", "Atenção"],
  ["--err", "Erro"],
  ["--info", "Informação"],
  ["--transfer", "Transferência"],
  ["--text", "Texto"],
  ["--text-2", "Texto 2"],
  ["--surface", "Superfície"],
  ["--surface-2", "Superfície 2"],
  ["--border", "Borda"],
] as const;

const ICONES_EXEMPLO: NomeIcone[] = [
  "users",
  "user",
  "calendar",
  "clipboard",
  "check-square",
  "message-circle",
  "phone",
  "upload",
  "download",
  "trash-2",
  "edit",
  "search",
];

const ALUNOS: AlunoResumo[] = [
  { id: 1, nome: "Ana Martins" },
  { id: 2, nome: "Bruno Silva", flag_coordenacao: true },
  { id: 3, nome: "Carla Lima" },
  { id: 4, nome: "Diego Souza" },
];

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
].map((nome, indice) => ({ valor: indice + 1, nome }));

const CHAMADAS: ChamadaResumo[] = [
  { id: 11, data: "2026-11-24", conteudo: "Frações" },
  { id: 12, data: "2026-11-26" },
  { id: 13, data: "2026-12-01", conteudo: "Equações" },
];

const MATRIZ_INICIAL: LinhaMatriz[] = [
  {
    aluno: ALUNOS[0],
    estados: ["frequente", "frequente", "frequente"],
    reposicoes_pendentes: [false, false, false],
    percentual: 100,
    total: 3,
  },
  {
    aluno: ALUNOS[1],
    estados: ["frequente", "ausente", "reposicao"],
    reposicoes_pendentes: [false, false, false],
    percentual: 66.7,
    total: 3,
  },
  {
    aluno: ALUNOS[2],
    estados: ["ausente", "transferencia", "frequente"],
    reposicoes_pendentes: [false, true, false],
    percentual: 50,
    total: 2,
  },
];

export function DesignSystemPage() {
  const { mostrar } = useToast();
  const [aba, setAba] = useState("chamada");
  const [turno, setTurno] = useState("manha");
  const [notificar, setNotificar] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [whatsAberto, setWhatsAberto] = useState(false);
  const [filtro, setFiltro] = useState({ mes: 12, ano: 2026 });
  const [presenca, setPresenca] = useState<EstadoPresenca>("frequente");
  const [matriz, setMatriz] = useState<LinhaMatriz[]>(MATRIZ_INICIAL);
  const tema = useTemaAtual();
  const cores = coresDoGrafico(tema);

  const busca = useTableFilter(ALUNOS, [
    (aluno) => aluno.nome,
    (aluno) => (aluno.flag_coordenacao ? "coordenação" : ""),
  ]);

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.filtrados.length} alunos`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  function mudarEstado(
    alunoId: number,
    chamadaId: number,
    estado: EstadoPresenca,
    reposicaoPendente = false,
  ) {
    setMatriz((atual) =>
      atual.map((linha) => {
        if (linha.aluno.id !== alunoId) {
          return linha;
        }
        const indice = CHAMADAS.findIndex((item) => item.id === chamadaId);
        if (indice < 0) {
          return linha;
        }
        const estados = [...linha.estados];
        const estadoAnterior = estados[indice] ?? "ausente";
        estados[indice] = estado;
        const pendentes = [...(linha.reposicoes_pendentes ?? [])];
        while (pendentes.length < estados.length) {
          pendentes.push(false);
        }
        pendentes[indice] =
          estado === "transferencia" ? reposicaoPendente : false;
        let total = linha.total;
        if (
          estadoAnterior === "transferencia" &&
          estado !== "transferencia"
        ) {
          total += 1;
        } else if (
          estadoAnterior !== "transferencia" &&
          estado === "transferencia"
        ) {
          total = Math.max(0, total - 1);
        }
        const presentes = estados.filter(
          (item) => item === "frequente" || item === "reposicao",
        ).length;
        return {
          ...linha,
          estados,
          reposicoes_pendentes: pendentes,
          total,
          percentual: total
            ? Math.round((presentes * 1000) / total) / 10
            : null,
        };
      }),
    );
  }

  return (
    <>
      <PageHeader
        trilha="Referência"
        title="Design system"
        description="Componentes do novo front-end. Serve para conferir estados, contraste, teclado e tamanhos antes de migrar as telas."
        actions={
          <Link to="/">
            <Button variant="secondary" iconLeft={<Icon name="arrow-left" />}>
              Voltar ao início
            </Button>
          </Link>
        }
      />

      <div className={styles.secoes}>
        <Card title="Cores">
          <div className={styles.cores}>
            {CORES.map(([variavel, nome]) => (
              <div key={variavel} className={styles.cor}>
                <span
                  className={styles.amostra}
                  style={{ background: `var(${variavel})` }}
                />
                <div>
                  <strong>{nome}</strong>
                  <code>{variavel}</code>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Tipografia">
          <div className={styles.tipografia}>
            <h1>Título de página</h1>
            <h2>Título de seção</h2>
            <h3>Subtítulo</h3>
            <p>
              Texto corrido em Figtree. A fonte é embarcada no projeto, então
              funciona sem internet.
            </p>
            <p className={styles.secundario}>
              Texto de apoio, usado em descrições e legendas.
            </p>
            <p className={styles.legenda}>Legenda e metadados</p>
          </div>
        </Card>

        <Card title="Botões">
          <div className={styles.grupo}>
            <div className={styles.linha}>
              <Button>Primário</Button>
              <Button variant="secondary">Secundário</Button>
              <Button variant="ghost">Fantasma</Button>
              <Button variant="danger">Perigo</Button>
            </div>
            <div className={styles.linha}>
              <Button size="sm">Pequeno</Button>
              <Button size="md">Médio</Button>
              <Button size="lg">Grande</Button>
            </div>
            <div className={styles.linha}>
              <Button loading>Carregando</Button>
              <Button disabled>Desabilitado</Button>
              <Button
                variant="secondary"
                iconLeft={<Icon name="plus-circle" />}
              >
                Com ícone
              </Button>
              <Button
                variant="ghost"
                aria-label="Editar exemplo"
                title="Editar"
              >
                <Icon name="edit" />
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Formulários">
          <div className={styles.gradeForm}>
            <Field label="Nome" htmlFor="ds-nome" required hint="Nome completo">
              <Input id="ds-nome" placeholder="Ana Martins" />
            </Field>
            <Field
              label="Telefone"
              htmlFor="ds-telefone"
              error="Informe DDD e número"
            >
              <Input id="ds-telefone" invalid defaultValue="(11) 9" />
            </Field>
            <Field label="Turma" htmlFor="ds-turma">
              <Select id="ds-turma" defaultValue="3a">
                <option value="3a">3A — Segunda e quarta</option>
                <option value="3b">3B — Terça e quinta</option>
              </Select>
            </Field>
            <Field label="Observação" htmlFor="ds-obs" hint="Até 500 caracteres">
              <Textarea id="ds-obs" placeholder="Opcional" />
            </Field>
          </div>

          <div className={styles.gradeForm}>
            <div className={styles.coluna}>
              <p className={styles.rotuloGrupo}>Escolha única</p>
              <Radio
                name="ds-turno"
                id="ds-manha"
                label="Manhã"
                checked={turno === "manha"}
                onChange={() => setTurno("manha")}
              />
              <Radio
                name="ds-turno"
                id="ds-tarde"
                label="Tarde"
                checked={turno === "tarde"}
                onChange={() => setTurno("tarde")}
              />
            </div>

            <div className={styles.coluna}>
              <p className={styles.rotuloGrupo}>Marcações</p>
              <Checkbox
                id="ds-frequente"
                label="Aluno frequente"
                defaultChecked
              />
              <Checkbox
                id="ds-coordenacao"
                label="Caso de coordenação"
                hint="Aparece com destaque na matriz"
              />
            </div>

            <div className={styles.coluna}>
              <p className={styles.rotuloGrupo}>Preferências</p>
              <Toggle
                id="ds-notificar"
                label="Avisar sobre faltas"
                checked={notificar}
                onChange={setNotificar}
              />
            </div>
          </div>
        </Card>

        <Card title="Etiquetas e avisos">
          <div className={styles.grupo}>
            <div className={styles.linha}>
              <Badge variant="success">Frequente</Badge>
              <Badge variant="warning">Atenção</Badge>
              <Badge variant="danger">Ausente</Badge>
              <Badge variant="info">Reposição</Badge>
              <Badge variant="neutral">Neutro</Badge>
            </div>
            <Alert variant="success" title="Tudo certo">
              As presenças foram salvas.
            </Alert>
            <Alert variant="warning" title="Confira antes de continuar">
              Esta turma ainda não tem chamadas neste mês.
            </Alert>
            <Alert variant="danger" title="Não foi possível salvar">
              Verifique os campos destacados.
            </Alert>
            <Alert variant="info">Novidade: a interface está em migração.</Alert>
          </div>

          <div className={styles.linha}>
            <Button
              variant="secondary"
              onClick={() =>
                mostrar({
                  mensagem: "Presenças salvas.",
                  variant: "success",
                })
              }
            >
              Mostrar aviso
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                mostrar({
                  mensagem: "Chamada removida.",
                  variant: "info",
                  acao: {
                    rotulo: "Desfazer",
                    onExecutar: () =>
                      mostrar({ mensagem: "Ação desfeita.", variant: "success" }),
                  },
                })
              }
            >
              Aviso com ação
            </Button>
          </div>
        </Card>

        <Card title="Abas">
          <Tabs
            ariaLabel="Exemplo de abas"
            valor={aba}
            onChange={setAba}
            itens={[
              { id: "chamada", rotulo: "Chamada" },
              { id: "mensagens", rotulo: "Mensagens", contagem: 3 },
              { id: "alunos", rotulo: "Alunos" },
            ]}
          />
          <p className={styles.resultado}>Aba selecionada: {aba}</p>
        </Card>

        <Card title="Tabela e ações" flush>
          <DataTable
            legenda="Exemplo de tabela de alunos"
            linhas={busca.filtrados}
            chaveLinha={(aluno) => aluno.id}
            colunas={[
              {
                chave: "nome",
                cabecalho: "Aluno",
                render: (aluno) => (
                  <span className={styles.pessoa}>
                    <span className={styles.avatar} aria-hidden="true">
                      {aluno.nome
                        .split(" ")
                        .map((parte) => parte[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    {aluno.nome}
                  </span>
                ),
              },
              {
                chave: "coordenacao",
                cabecalho: "Coordenação",
                render: (aluno) =>
                  aluno.flag_coordenacao ? (
                    <Badge variant="warning">Sim</Badge>
                  ) : (
                    <span className={styles.secundario}>Não</span>
                  ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (aluno) => (
                  <RowActions
                    alvo={aluno.nome}
                    acoes={[
                      {
                        rotulo: "Editar",
                        icone: "edit",
                        onClick: () =>
                          mostrar({
                            mensagem: `Editar ${aluno.nome}`,
                            variant: "info",
                          }),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setConfirmar(true),
                      },
                    ]}
                  />
                ),
              },
            ]}
            vazio={
              <EmptyState
                title="Nenhum aluno encontrado"
                description="Ajuste a busca ou cadastre um novo aluno."
              />
            }
          />
          <div className={styles.rodapeTabela}>
            <SearchBar
              valor={busca.busca}
              onChange={busca.definirBusca}
              contagem={contagem}
              placeholder="Pesquisar por nome…"
            />
          </div>
        </Card>

        <Card title="Estado vazio">
          <EmptyState
            icon={<Icon name="users" size={22} />}
            title="Nenhum aluno encontrado"
            description="Ajuste a busca ou cadastre um novo aluno para começar."
            action={
              <Button iconLeft={<Icon name="plus-circle" />}>Novo aluno</Button>
            }
          />
        </Card>

        <Card title="Diálogos">
          <div className={styles.linha}>
            <Button variant="danger" onClick={() => setConfirmar(true)}>
              Abrir confirmação
            </Button>
            <Button variant="secondary" onClick={() => setModalAberto(true)}>
              Abrir modal
            </Button>
          </div>
          <p className={styles.ajuda}>
            Teste o teclado: Tab fica preso no diálogo, Esc fecha e o foco
            volta para o botão que abriu.
          </p>
        </Card>

        <Card title="Filtro de mês e ano">
          <MonthYearFilter
            mes={filtro.mes}
            ano={filtro.ano}
            meses={MESES}
            onChange={setFiltro}
          />
          <p className={styles.resultado}>
            Selecionado: {MESES[filtro.mes - 1]?.nome} de {filtro.ano}
          </p>
        </Card>

        <Card title="Presença por aluno">
          <div className={styles.linha}>
            <AttendanceCheckbox
              alunoNome="Ana Martins"
              data="17/09/2026"
              estado={presenca}
              onChange={setPresenca}
            />
            <span className={styles.resultado}>Estado: {presenca}</span>
          </div>
        </Card>

        <Card title="Matriz de presenças" flush>
          <div className={styles.avisoMatriz}>
            <Alert variant="info">
              Cada célula é um checkbox colorido. Clique alterna presente e
              ausente em chamadas em lançamento; em chamadas já lançadas,
              botão direito (ou Shift+Enter) escolhe o estado. Transferência
              (azul ⇄) tem situação de reposição própria, dispensada ou
              pendente.
            </Alert>
          </div>
          <AttendanceMatrix
            chamadas={CHAMADAS}
            linhas={matriz}
            onMudarEstado={mudarEstado}
          />
        </Card>

        <Card title="Formulário de chamada">
          <AttendanceForm
            materias={[
              { id: 1, nome: "Matemática" },
              { id: 2, nome: "Português" },
            ]}
            alunos={ALUNOS}
            iniciais={{ presentes: [1, 2] }}
            onSubmit={(payload) =>
              mostrar({
                mensagem: `Chamada de ${payload.data} com ${payload.presentes.length} presente(s).`,
                variant: "success",
              })
            }
          />
        </Card>

        <Card title="Cartões de turma">
          <div className={styles.gradeTurmas}>
            <ClassCard
              titulo="Turma 3A"
              subtitulo="Informática · Segunda e quarta · 19h"
              percentual={94}
              etiqueta={{ texto: "Bom", variant: "success" }}
              detalhe="18 alunos ativos"
              acao={
                <Button size="sm" variant="secondary">
                  Abrir chamada
                </Button>
              }
            />
            <ClassCard
              titulo="Turma 3B"
              subtitulo="Informática · Terça e quinta · 20h"
              percentual={78}
              etiqueta={{ texto: "Atenção", variant: "warning" }}
              detalhe="14 alunos ativos"
              acao={
                <Button size="sm" variant="secondary">
                  Abrir chamada
                </Button>
              }
            />
            <ClassCard
              titulo="Turma 2A"
              subtitulo="Informática · Sábado · 9h"
              percentual={null}
              detalhe="Sem chamadas em dezembro"
            />
          </div>
        </Card>

        <Card title="Gráficos (ApexCharts)">
          <div className={styles.graficos}>
            <Grafico
              tipo="bar"
              altura={260}
              rotulo="Exemplo de frequência por turma em gráfico de barras"
              series={[
                { name: "Frequência", data: [94, 78, 62] },
              ]}
              opcoes={{
                xaxis: { categories: ["Turma 3A", "Turma 3B", "Turma 2A"] },
                yaxis: {
                  min: 0,
                  max: 100,
                  labels: {
                    formatter: (valor) => `${Math.round(valor)}%`,
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${Number(valor ?? 0).toFixed(1)}%` },
                },
              }}
            />
            <Grafico
              tipo="donut"
              altura={260}
              rotulo="Exemplo de distribuição de presenças em gráfico de rosca"
              series={[18, 4, 3, 2]}
              opcoes={{
                labels: [
                  "Frequente",
                  "Reposição",
                  "Ausente",
                  "Transferência",
                ],
                colors: [
                  cores.verde,
                  cores.amarelo,
                  cores.vermelho,
                  cores.azul,
                ],
                legend: { position: "bottom" },
                stroke: { width: 2, colors: [cores.fundo] },
                plotOptions: {
                  pie: {
                    donut: {
                      size: "70%",
                      labels: {
                        show: true,
                        total: {
                          show: true,
                          label: "Registros",
                          formatter: () => "27",
                        },
                      },
                    },
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${valor} registro(s)` },
                },
              }}
            />
          </div>
        </Card>

        <Card title="Mensagem de WhatsApp">
          <div className={styles.linha}>
            <Button
              variant="secondary"
              iconLeft={<Icon name="message-circle" />}
              onClick={() => setWhatsAberto(true)}
            >
              Prévia da mensagem
            </Button>
          </div>
        </Card>

        <Card title="Ícones">
          <div className={styles.icones}>
            {ICONES_EXEMPLO.map((nome) => (
              <div key={nome} className={styles.icone}>
                <Icon name={nome} size={20} />
                <code>{nome}</code>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        aberto={confirmar}
        titulo="Excluir aluno?"
        mensagem="Esta ação remove o cadastro e as matrículas. Não pode ser desfeita."
        confirmarRotulo="Excluir"
        onConfirmar={() => {
          setConfirmar(false);
          mostrar({ mensagem: "Aluno excluído.", variant: "danger" });
        }}
        onCancelar={() => setConfirmar(false)}
      />

      <Modal
        aberto={modalAberto}
        titulo="Detalhes do aluno"
        descricao="Exemplo de modal com foco preso e fechamento por Esc."
        aoFechar={() => setModalAberto(false)}
        acoes={
          <>
            <Button variant="secondary" onClick={() => setModalAberto(false)}>
              Fechar
            </Button>
            <Button onClick={() => setModalAberto(false)}>Salvar</Button>
          </>
        }
      >
        <Field label="Nome" htmlFor="ds-modal-nome">
          <Input id="ds-modal-nome" defaultValue="Ana Martins" />
        </Field>
      </Modal>

      <WhatsAppModal
        aberto={whatsAberto}
        aluno={{ nome: "Ana Martins", responsavel: "Marta Martins" }}
        telefones={[
          {
            rotulo: "Celular",
            exibido: "(11) 99999-0000",
            numero_wa: "5511999990000",
            wa_link: "https://wa.me/5511999990000?text=Ol%C3%A1",
          },
        ]}
        mensagem={
          "Olá, Marta! Aqui é do cursinho.\n\nA Ana ficou com 42% de presença em novembro. Podemos conversar sobre as faltas?"
        }
        onFechar={() => setWhatsAberto(false)}
      />
    </>
  );
}
