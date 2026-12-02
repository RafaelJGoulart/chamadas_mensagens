import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { DesignSystemPage } from "./pages/DesignSystem";
import { InicioPage } from "./pages/Inicio";
import { NaoEncontradaPage } from "./pages/NaoEncontrada";

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: <InicioPage /> },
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
