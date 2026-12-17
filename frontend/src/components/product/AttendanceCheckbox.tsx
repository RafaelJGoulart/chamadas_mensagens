import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { EstadoPresenca } from "../../types/models";
import { Icon } from "../base/Icon";
import styles from "./AttendanceCheckbox.module.css";

const ROTULOS: Record<EstadoPresenca, string> = {
  frequente: "Presente",
  ausente: "Ausente",
  reposicao: "Reposição",
};

const OPCOES: { valor: EstadoPresenca; rotulo: string; amostra: string }[] = [
  { valor: "frequente", rotulo: "Presente", amostra: "amostraFrequente" },
  { valor: "reposicao", rotulo: "Reposição", amostra: "amostraReposicao" },
  { valor: "ausente", rotulo: "Ausente", amostra: "amostraAusente" },
];

export interface AttendanceCheckboxProps {
  estado: EstadoPresenca;
  onChange: (estado: EstadoPresenca) => void;
  /** Nome do aluno para o rótulo acessível. */
  alunoNome: string;
  /** Data já formatada, usada no rótulo acessível. */
  data: string;
  disabled?: boolean;
  /**
   * Permite alternar presente/ausente com o clique esquerdo.
   * Use `false` em chamadas já lançadas: nesse caso a alteração acontece
   * somente pelo menu do botão direito (ou Shift+Enter/tecla Menu).
   */
  permitirClique?: boolean;
}

/**
 * Checkbox de presença com três cores: vazio/vermelho = ausente,
 * verde = presente e amarelo = reposição.
 *
 * Quando `permitirClique` está ativo (padrão, chamadas em lançamento), o
 * clique alterna entre presente e ausente. O menu de estados abre sempre com
 * o botão direito ou Shift+Enter; em chamadas já lançadas é a única forma de
 * alterar o estado.
 */
export function AttendanceCheckbox({
  estado,
  onChange,
  alunoNome,
  data,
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
      x: Math.max(8, Math.min(x, window.innerWidth - 200)),
      y: Math.max(8, Math.min(y, window.innerHeight - 168)),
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
  const rotulo = `Presença de ${alunoNome} em ${data}: ${ROTULOS[estado]}`;
  const instrucao = permitirClique
    ? "clique para alternar, botão direito para escolher"
    : "botão direito para alterar o estado";

  return (
    <>
      <button
        ref={botao}
        type="button"
        role="checkbox"
        aria-checked={estado === "reposicao" ? "mixed" : marcado}
        aria-label={rotulo}
        title={`${ROTULOS[estado]} · ${instrucao}`}
        className={`${styles.caixa} ${styles[estado]}`}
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
        {marcado ? <span className={styles.marca} aria-hidden="true" /> : null}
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
                    onClick={() => {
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
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
