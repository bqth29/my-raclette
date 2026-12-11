import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { PublicOnly } from './components/routing/PublicOnly';
import { RequireAuth, WELCOME_PATH } from './components/routing/RequireAuth';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import RaclettePage from './pages/RaclettePage';
import WelcomePage from './pages/WelcomePage';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path={WELCOME_PATH} element={<WelcomePage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="raclette/:id" element={<RaclettePage />} />
          <Route path="profil" element={<ProfilePage />} />
          <Route path="profil/:id" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
