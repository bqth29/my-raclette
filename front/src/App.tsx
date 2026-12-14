import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { PublicOnly } from './components/routing/PublicOnly';
import { RequireAuth, WELCOME_PATH } from './components/routing/RequireAuth';
import HomePage from './pages/HomePage';
import JoinPage from './pages/JoinPage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import RaclettePage from './pages/RaclettePage';
import WelcomePage from './pages/WelcomePage';
import { JOIN_PATH } from './utils/raclette';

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
          <Route path={`${JOIN_PATH.slice(1)}/:token`} element={<JoinPage />} />
          <Route path="profil" element={<ProfilePage />} />
          <Route path="profil/:id" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
