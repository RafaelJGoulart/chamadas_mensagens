import { NavLink, Outlet } from "react-router-dom";
import { Icon } from "../base/Icon";
import { useTheme } from "../../hooks/useTheme";
import styles from "./AppShell.module.css";

const LINKS = [
  { para: "/", rotulo: "Início" },
  { para: "/alunos", rotulo: "Alunos" },
  { para: "/cursos", rotulo: "Cursos" },
  { para: "/turmas", rotulo: "Turmas" },
  { para: "/matriculas", rotulo: "Matrículas" },
  { para: "/chamadas", rotulo: "Chamadas" },
  { para: "/relatorios", rotulo: "Relatórios" },
  { para: "/contato", rotulo: "Contato" },
  { para: "/importacao", rotulo: "Importação" },
];

export function AppShell() {
  const { tema, alternar } = useTheme();

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#conteudo">
        Ir para o conteúdo
      </a>

      <header className={styles.header}>
        <NavLink to="/" className={styles.marca}>
          <span className={styles.logo} aria-hidden="true">
            C
          </span>
          <span className={styles.nome}>Sistema de chamadas</span>
        </NavLink>

        <nav className={styles.nav} aria-label="Navegação principal">
          {LINKS.map((link) => (
            <NavLink
              key={link.para}
              to={link.para}
              end={link.para === "/"}
              className={({ isActive }) =>
                [styles.link, isActive ? styles.ativo : ""]
                  .filter(Boolean)
                  .join(" ")
              }
            >
              {link.rotulo}
            </NavLink>
          ))}
        </nav>

        <div className={styles.acoes}>
          <NavLink to="/design-system" className={styles.linkSecundario}>
            Design system
          </NavLink>
          <button
            type="button"
            className={styles.tema}
            onClick={alternar}
            aria-label={
              tema === "claro" ? "Ativar tema escuro" : "Ativar tema claro"
            }
            title={tema === "claro" ? "Tema escuro" : "Tema claro"}
          >
            <Icon name={tema === "claro" ? "moon" : "sun"} size={18} />
          </button>
        </div>
      </header>

      <main id="conteudo" className={styles.conteudo}>
        <Outlet />
      </main>

      <footer className={styles.rodape}>
        <span>Sistema de chamadas — React</span>
        <span>Flask + API JSON</span>
      </footer>
    </div>
  );
}
