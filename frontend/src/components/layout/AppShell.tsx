import { NavLink, Outlet } from "react-router-dom";
import { Icon } from "../base/Icon";
import type { NomeIcone } from "../base/icones";
import { Logo } from "./Logo";
import { useTheme } from "../../hooks/useTheme";
import styles from "./AppShell.module.css";

const VERSAO = "2.1.0";

interface LinkNavegacao {
  para: string;
  rotulo: string;
  icone: NomeIcone;
}

interface GrupoNavegacao {
  titulo: string;
  links: LinkNavegacao[];
}

const GRUPOS: GrupoNavegacao[] = [
  {
    titulo: "Visão geral",
    links: [{ para: "/", rotulo: "Início", icone: "pie-chart" }],
  },
  {
    titulo: "Cadastros",
    links: [
      { para: "/alunos", rotulo: "Alunos", icone: "users" },
      { para: "/cursos", rotulo: "Cursos", icone: "book-open" },
      { para: "/turmas", rotulo: "Turmas", icone: "layers" },
      { para: "/matriculas", rotulo: "Matrículas", icone: "check-square" },
    ],
  },
  {
    titulo: "Acompanhamento",
    links: [
      { para: "/chamadas", rotulo: "Chamadas", icone: "clipboard" },
      { para: "/relatorios", rotulo: "Relatórios", icone: "bar-chart-2" },
      { para: "/contato", rotulo: "Contato", icone: "message-circle" },
    ],
  },
  {
    titulo: "Sistema",
    links: [{ para: "/importacao", rotulo: "Importação", icone: "upload" }],
  },
];

export function AppShell() {
  const { tema, alternar } = useTheme();
  const rotuloTema = tema === "claro" ? "Tema escuro" : "Tema claro";

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#conteudo">
        Ir para o conteúdo
      </a>

      <aside className={styles.barra} aria-label="Menu lateral">
        <NavLink
          to="/"
          end
          className={styles.marca}
          title="Sistema de chamadas"
          aria-label="Sistema de chamadas — início"
        >
          <Logo size={34} className={styles.logo} />
          <span className={styles.marcaTexto}>
            <strong className={styles.nome}>Sistema de chamadas</strong>
            <span className={styles.subtitulo}>Frequência e contato</span>
          </span>
        </NavLink>

        <nav className={styles.nav} aria-label="Navegação principal">
          {GRUPOS.map((grupo) => (
            <div key={grupo.titulo} className={styles.grupo}>
              <span className={styles.grupoTitulo}>{grupo.titulo}</span>
              {grupo.links.map((link) => (
                <NavLink
                  key={link.para}
                  to={link.para}
                  end={link.para === "/"}
                  title={link.rotulo}
                  className={({ isActive }) =>
                    [styles.link, isActive ? styles.ativo : ""]
                      .filter(Boolean)
                      .join(" ")
                  }
                >
                  <Icon
                    name={link.icone}
                    size={18}
                    className={styles.icone}
                  />
                  <span className={styles.rotulo}>{link.rotulo}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.rodapeLateral}>
          <NavLink
            to="/design-system"
            title="Design system"
            className={({ isActive }) =>
              [styles.linkSecundario, isActive ? styles.ativoSecundario : ""]
                .filter(Boolean)
                .join(" ")
            }
          >
            <Icon name="eye" size={17} />
            <span className={styles.rotulo}>Design system</span>
          </NavLink>
          <button
            type="button"
            className={styles.tema}
            onClick={alternar}
            aria-label={
              tema === "claro" ? "Ativar tema escuro" : "Ativar tema claro"
            }
            title={rotuloTema}
          >
            <Icon name={tema === "claro" ? "moon" : "sun"} size={17} />
            <span className={styles.rotulo}>{rotuloTema}</span>
          </button>
          <span className={styles.versao}>
            <span className={styles.versaoPonto} aria-hidden="true" />
            Versão {VERSAO}
          </span>
        </div>
      </aside>

      <div className={styles.areaConteudo}>
        <main id="conteudo" className={styles.conteudo} tabIndex={-1}>
          <Outlet />
        </main>
        <footer className={styles.rodape}>
          <span>Sistema de chamadas · versão {VERSAO}</span>
          <span>Flask + API JSON · React</span>
        </footer>
      </div>
    </div>
  );
}
