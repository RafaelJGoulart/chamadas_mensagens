import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ToastContext,
  type ToastInput,
  type ToastVariant,
} from "../../hooks/useToast";
import { Icon } from "./Icon";
import type { NomeIcone } from "./icones";
import styles from "./Toast.module.css";

interface Aviso extends ToastInput {
  id: number;
}

const ICONE: Record<ToastVariant, NomeIcone> = {
  success: "check",
  warning: "alert-triangle",
  danger: "alert-triangle",
  info: "bell",
};

let proximoId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const temporizadores = useRef(new Map<number, number>());

  const remover = useCallback((id: number) => {
    setAvisos((atuais) => atuais.filter((aviso) => aviso.id !== id));
    const timer = temporizadores.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      temporizadores.current.delete(id);
    }
  }, []);

  const mostrar = useCallback(
    (aviso: ToastInput) => {
      const id = proximoId++;
      setAvisos((atuais) => [...atuais.slice(-2), { ...aviso, id }]);
      const duracao = aviso.duracao ?? 5000;
      if (duracao > 0) {
        const timer = window.setTimeout(() => remover(id), duracao);
        temporizadores.current.set(id, timer);
      }
    },
    [remover],
  );

  useEffect(() => {
    const mapa = temporizadores.current;
    return () => {
      mapa.forEach((timer) => window.clearTimeout(timer));
      mapa.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      <div className={styles.regiao} role="status" aria-live="polite">
        {avisos.map((aviso) => {
          const variante = aviso.variant ?? "info";
          return (
            <div key={aviso.id} className={styles.toast}>
              <span className={styles[variante]}>
                <Icon name={ICONE[variante]} size={18} />
              </span>
              <span className={styles.mensagem}>{aviso.mensagem}</span>
              {aviso.acao ? (
                <button
                  type="button"
                  className={styles.acao}
                  onClick={() => {
                    aviso.acao?.onExecutar();
                    remover(aviso.id);
                  }}
                >
                  {aviso.acao.rotulo}
                </button>
              ) : null}
              <button
                type="button"
                className={styles.fechar}
                onClick={() => remover(aviso.id)}
                aria-label="Fechar aviso"
              >
                &times;
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
