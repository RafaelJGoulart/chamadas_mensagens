import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { DesignSystemPage } from "./pages/DesignSystem";
import { InicioPage } from "./pages/Inicio";
import { NaoEncontradaPage } from "./pages/NaoEncontrada";
import { FormularioAlunoPage } from "./pages/Alunos/FormularioAluno";
import { ListarAlunosPage } from "./pages/Alunos/ListarAlunos";
import { FormularioCursoPage } from "./pages/Cursos/FormularioCurso";
import { ListarCursosPage } from "./pages/Cursos/ListarCursos";
import { FormularioTurmaPage } from "./pages/Turmas/FormularioTurma";
import { ListarTurmasPage } from "./pages/Turmas/ListarTurmas";

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: <InicioPage /> },
        { path: "alunos", element: <ListarAlunosPage /> },
        { path: "alunos/novo", element: <FormularioAlunoPage /> },
        { path: "alunos/:id/editar", element: <FormularioAlunoPage /> },
        { path: "turmas", element: <ListarTurmasPage /> },
        { path: "turmas/nova", element: <FormularioTurmaPage /> },
        { path: "turmas/:id/editar", element: <FormularioTurmaPage /> },
        { path: "cursos", element: <ListarCursosPage /> },
        { path: "cursos/novo", element: <FormularioCursoPage /> },
        { path: "cursos/:id/editar", element: <FormularioCursoPage /> },
        { path: "design-system", element: <DesignSystemPage /> },
        { path: "*", element: <NaoEncontradaPage /> },
      ],
    },
  ],
  { basename: "/app" },
);

export function App() {
  return <RouterProvider router={router} />;
}
