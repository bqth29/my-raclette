import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export const WELCOME_PATH = '/bienvenue';

/**
 * Protège les routes privées. Les données applicatives (AppProvider) ne sont chargées
 * que pour un utilisateur connecté, et sont réinitialisées à chaque changement de compte.
 */
export function RequireAuth() {
  const { userId } = useAuth();
  const location = useLocation();

  if (!userId) {
    return <Navigate to={WELCOME_PATH} replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <AppProvider key={userId} userId={userId}>
      <Outlet />
    </AppProvider>
  );
}
