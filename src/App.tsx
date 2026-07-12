import { createHashRouter, Link, Outlet, RouterProvider } from "react-router-dom";
import { PriceProvider } from "./state/PriceContext";
import { LevelsProvider } from "./state/LevelsContext";
import SummaryPage from "./pages/SummaryPage";
import ItemDetailPage from "./pages/ItemDetailPage";

function Layout() {
  return (
    <>
      <site-header site-title="Dr Joseph Early"></site-header>
      <div className="app">
        <header className="app-header">
          <h1 className="app-title">
            <Link to="/">
              OSRS <span>Production</span> Pareto
            </Link>
          </h1>
        </header>
        <Outlet />
      </div>
    </>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <SummaryPage /> },
      { path: "/item/:name", element: <ItemDetailPage /> },
    ],
  },
]);

export default function App() {
  return (
    <LevelsProvider>
      <PriceProvider>
        <RouterProvider router={router} />
      </PriceProvider>
    </LevelsProvider>
  );
}
