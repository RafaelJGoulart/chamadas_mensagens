import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { EstadoPresenca } from "../../types/models";
import { Icon } from "../base/Icon";
import styles from "./AttendanceCheckbox.module.css";

const ROTULOS: Record<EstadoPresenca, string> = {
  frequente: "Presente",
  ausente: "Ausente",
  reposicao: "Reposição",
  transferencia: "Transferência",
};

const OPCOES: { valor: EstadoPresenca; rotulo: string; amostra: string }[] = [
  { valor: "frequente", rotulo: "Presente", amostra: "amostraFrequente" },
  { valor: "reposicao", rotulo: "Reposição", amostra: "amostraReposicao" },
  {
    valor: "transferencia",
    rotulo: "Transferência",
    amostra: "amostraTransferencia",
  },
  { valor: "ausente", rotulo: "Ausente", amostra: "amostraAusente" },
];

export interface AttendanceCheckboxProps {
  estado: EstadoPresenca;
  /**
   * Segundo argumento indica a situação da reposição (pendente/dispensada)
   * quando o estado escolhido é `transferencia`.
   */
  onChange: (estado: EstadoPresenca, reposicaoPendente?: boolean) => void;
  /** Nome do aluno para o rótulo acessível. */
  alunoNome: string;
  /** Data já formatada, usada no rótulo acessível. */
  data: string;
  /** Situação da reposição quando `estado` é `transferencia`. */
  reposicaoPendente?: boolean;
  disabled?: boolean;
  /**
   * Permite alternar presente/ausente com o clique esquerdo.
   * Use `false` em chamadas já lançadas: nesse caso a alteração acontece
   * somente pelo menu do botão direito (ou Shift+Enter/tecla Menu).
   */
  permitirClique?: boolean;
}

/**
 * Checkbox de presença com quatro estados visuais: vazio/vermelho = ausente,
 * verde = presente, amarelo = reposição e azul = transferência (⇄).
 *
 * A transferência tem uma situação de reposição separada (dispensada ou
 * pendente), escolhida no próprio menu quando o estado é transferência.
 * O menu de estados abre sempre com o botão direito ou Shift+Enter; em
 * chamadas já lançadas é a única forma de alterar o estado.
 */
export function AttendanceCheckbox({
  estado,
  onChange,
  alunoNome,
  data,
  reposicaoPendente = false,
  disabled = false,
  permitirClique = true,
}: AttendanceCheckboxProps) {
  const botao = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [posicao, setPosicao] = useState<{ x: number; y: number } | null>(null);
  const aberto = posicao !== null;

  function alternar() {
    if (disabled || !permitirClique) return;
    onChange(estado === "ausente" ? "frequente" : "ausente");
  }

  function abrirMenu(x: number, y: number) {
    if (disabled) return;
    setPosicao({
      x: Math.max(8, Math.min(x, window.innerWidth - 236)),
      y: Math.max(8, Math.min(y, window.innerHeight - 260)),
    });
  }

  function abrirMenuPeloBotao() {
    const retangulo = botao.current?.getBoundingClientRect();
    if (!retangulo) return;
    abrirMenu(retangulo.left, retangulo.bottom + 6);
  }

  function fecharMenu(devolverFoco = false) {
    setPosicao(null);
    if (devolverFoco) botao.current?.focus();
  }

  useEffect(() => {
    if (!aberto) return;

    function aoApontar(evento: PointerEvent) {
      if (!menu.current?.contains(evento.target as Node)) {
        fecharMenu();
      }
    }

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        fecharMenu(true);
      }
    }

    function aoRolar() {
      fecharMenu();
    }

    document.addEventListener("pointerdown", aoApontar);
    document.addEventListener("keydown", aoTeclar);
    window.addEventListener("scroll", aoRolar, true);
    window.addEventListener("resize", aoRolar);

    const foco = menu.current?.querySelector<HTMLButtonElement>(
      '[aria-checked="true"]',
    );
    (foco ?? menu.current?.querySelector("button"))?.focus();

    return () => {
      document.removeEventListener("pointerdown", aoApontar);
      document.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("scroll", aoRolar, true);
      window.removeEventListener("resize", aoRolar);
    };
  }, [aberto]);

  const marcado = estado !== "ausente";
  const descricao =
    estado === "transferencia"
      ? `Transferência — reposição ${
          reposicaoPendente ? "pendente" : "dispensada"
        }`
      : ROTULOS[estado];
  const rotulo = `Presença de ${alunoNome} em ${data}: ${descricao}`;
  const instrucao = permitirClique
    ? "clique para alternar, botão direito para escolher"
    : "botão direito para alterar o estado";

  return (
    <>
      <button
        ref={botao}
        type="button"
        role="checkbox"
        aria-checked={
          estado === "reposicao" || estado === "transferencia"
            ? "mixed"
            : marcado
        }
        aria-label={rotulo}
        title={`${descricao} · ${instrucao}`}
        className={`${styles.caixa} ${styles[estado]} ${
          estado === "transferencia" && reposicaoPendente
            ? styles.pendente
            : ""
        }`}
        disabled={disabled}
        onClick={alternar}
        onContextMenu={(evento) => {
          evento.preventDefault();
          abrirMenu(evento.clientX, evento.clientY);
        }}
        onKeyDown={(evento) => {
          if (
            evento.key === "ContextMenu" ||
            (evento.shiftKey && evento.key === "Enter")
          ) {
            evento.preventDefault();
            abrirMenuPeloBotao();
          }
        }}
      >
        {estado === "transferencia" ? (
          <span className={styles.simbolo} aria-hidden="true">
            ⇄
          </span>
        ) : marcado ? (
          <span className={styles.marca} aria-hidden="true" />
        ) : null}
      </button>

      {aberto
        ? createPortal(
            <div
              ref={menu}
              className={styles.menu}
              role="menu"
              aria-label={`Estado de presença de ${alunoNome} em ${data}`}
              style={{ left: posicao.x, top: posicao.y }}
            >
              {OPCOES.map((opcao) => {
                const ativo = opcao.valor === estado;
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    role="menuitemradio"
                    aria-checked={ativo}
                    className={styles.item}
                    title={
                      estado === "transferencia" &&
                      opcao.valor === "reposicao"
                        ? "Registrar reposição do conteúdo transferido"
                        : undefined
                    }
                    onClick={() => {
                      if (opcao.valor === "transferencia") {
                        if (estado !== "transferencia") {
                          onChange("transferencia", false);
                        }
                        return;
                      }
                      onChange(opcao.valor);
                      fecharMenu(true);
                    }}
                  >
                    <span
                      className={`${styles.amostra} ${styles[opcao.amostra]}`}
                      aria-hidden="true"
                    />
                    {opcao.rotulo}
                    {ativo ? (
                      <Icon name="check" size={14} className={styles.marcador} />
                    ) : null}
                  </button>
                );
              })}

              {estado === "transferencia" ? (
                <div
                  className={styles.secao}
                  role="group"
                  aria-label="Situação da reposição"
                >
                  <span className={styles.secaoTitulo}>
                    Situação da reposição
                  </span>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={reposicaoPendente}
                    className={styles.item}
                    onClick={() => {
                      onChange("transferencia", true);
                      fecharMenu(true);
                    }}
                  >
                    <span
                      className={`${styles.amostra} ${styles.amostraPendente}`}
                      aria-hidden="true"
                    />
                    Reposição pendente
                    {reposicaoPendente ? (
                      <Icon name="check" size={14} className={styles.marcador} />
                    ) : null}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={!reposicaoPendente}
                    className={styles.item}
                    onClick={() => {
                      onChange("transferencia", false);
                      fecharMenu(true);
                    }}
                  >
                    <span
                      className={`${styles.amostra} ${styles.amostraDispensada}`}
                      aria-hidden="true"
                    />
                    Reposição dispensada
                    {!reposicaoPendente ? (
                      <Icon name="check" size={14} className={styles.marcador} />
                    ) : null}
                  </button>
                </div>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
