import { createHashRouter, Link, NavLink, Outlet, RouterProvider } from 'react-router-dom';
import { PRODUCTION_SKILLS, SKILL_LABEL } from './engine/model';
import { PriceProvider } from './state/PriceContext';
import { LevelsProvider } from './state/LevelsContext';
import SummaryPage from './pages/SummaryPage';
import ItemDetailPage from './pages/ItemDetailPage';
import SkillPage from './pages/SkillPage';

function Layout() {
  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          <Link to="/">OSRS <span>Production</span> Pareto</Link>
        </h1>
        <nav className="app-nav">
          {PRODUCTION_SKILLS.map(skill => (
            <NavLink
              key={skill}
              to={`/skill/${skill}`}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {SKILL_LABEL[skill]}
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  );
}

const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <SummaryPage /> },
      { path: '/item/:name', element: <ItemDetailPage /> },
      { path: '/skill/:skill', element: <SkillPage /> },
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
