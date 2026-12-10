import { createContext, useContext } from "react";

export type ToastVariant = "success" | "warning" | "danger" | "info";

export interface ToastAction {
  rotulo: string;
  onExecutar: () => void;
}

export interface ToastInput {
  mensagem: string;
  variant?: ToastVariant;
  acao?: ToastAction;
  /** Milissegundos; 0 mantém o aviso até fechar. */
  duracao?: number;
}

export interface ToastApi {
  mostrar: (aviso: ToastInput) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const contexto = useContext(ToastContext);
  if (!contexto) {
    throw new Error("useToast precisa estar dentro de <ToastProvider>");
  }
  return contexto;
}
