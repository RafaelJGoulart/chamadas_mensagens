import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "apexcharts/dist/apexcharts.css";
import { App } from "./App";
import { Providers } from "./app/providers";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/base.css";

const raiz = document.getElementById("root");
if (!raiz) {
  throw new Error("Elemento #root não encontrado");
}

createRoot(raiz).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>,
);
