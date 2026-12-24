import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import LoadingScreen from "@/components/LoadingScreen";
import ConnectionProblem from "@/components/ConnectionProblem";
import { loginLink } from "@/lib/authReturnTo";

// Portero de las páginas privadas.
//   comprobando la sesión -> pantalla de carga
//   hay sesión pero no se puede comprobar (sin red, servidor caído) -> reintentar, sin cerrarla
//   sin sesión -> al login, recordando a qué página se quería ir
export default function ProtectedRoute() {
  const { isAuthenticated, isLoadingAuth, authError } = useAuth();
  const location = useLocation();

  if (isAuthenticated) return <Outlet />;
  if (isLoadingAuth) return <LoadingScreen />;
  if (authError) return <ConnectionProblem message={authError.message} />;

  return <Navigate to={loginLink(`${location.pathname}${location.search}`)} replace />;
}
