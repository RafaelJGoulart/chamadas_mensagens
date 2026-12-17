import {
  Navigate,
  createBrowserRouter,
  RouterProvider,
  useParams,
} from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { DesignSystemPage } from "./pages/DesignSystem";
import { InicioPage } from "./pages/Inicio";
import { NaoEncontradaPage } from "./pages/NaoEncontrada";
import { FormularioAlunoPage } from "./pages/Alunos/FormularioAluno";
import { ListarAlunosPage } from "./pages/Alunos/ListarAlunos";
import { FormularioChamadaPage } from "./pages/Chamadas/FormularioChamada";
import { ListarChamadasPage } from "./pages/Chamadas/ListarChamadas";
import { MatrizChamadaPage } from "./pages/Chamadas/MatrizChamada";
import { FormularioCursoPage } from "./pages/Cursos/FormularioCurso";
import { ListarCursosPage } from "./pages/Cursos/ListarCursos";
import { FormularioTurmaPage } from "./pages/Turmas/FormularioTurma";
import { ListarTurmasPage } from "./pages/Turmas/ListarTurmas";
import { FormularioMatriculaPage } from "./pages/Matriculas/FormularioMatricula";
import { ListarMatriculasPage } from "./pages/Matriculas/ListarMatriculas";
import { ListarRelatoriosPage } from "./pages/Relatorios/ListarRelatorios";
import { FormularioContatoPage } from "./pages/Contato/FormularioContato";
import { ImportarPlanilhasPage } from "./pages/Importacao/ImportarPlanilhas";

function RedirecionarMaterias() {
  const { cursoId } = useParams();
  return <Navigate to={`/cursos/${cursoId}/editar`} replace />;
}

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
        { path: "cursos/:cursoId/materias", element: <RedirecionarMaterias /> },
        { path: "matriculas", element: <ListarMatriculasPage /> },
        { path: "matriculas/nova", element: <FormularioMatriculaPage /> },
        { path: "matriculas/:id/editar", element: <FormularioMatriculaPage /> },
        { path: "chamadas", element: <ListarChamadasPage /> },
        { path: "chamadas/nova", element: <FormularioChamadaPage /> },
        { path: "chamadas/turma/:turmaId", element: <MatrizChamadaPage /> },
        { path: "relatorios", element: <ListarRelatoriosPage /> },
        { path: "contato", element: <FormularioContatoPage /> },
        { path: "importacao", element: <ImportarPlanilhasPage /> },
        { path: "design-system", element: <DesignSystemPage /> },
        { path: "*", element: <NaoEncontradaPage /> },
      ],
    },
  ],
);

export function App() {
  return <RouterProvider router={router} />;
}
