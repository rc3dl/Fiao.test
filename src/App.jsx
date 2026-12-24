import React, { lazy, Suspense } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientInstance } from "@/lib/query-client";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import LoadingScreen from "@/components/LoadingScreen";
import PageTitle from "@/components/PageTitle";
import ProfileGate from "@/components/ProfileGate";
import ProtectedRoute from "@/components/ProtectedRoute";
import ScrollToTop from "@/components/ScrollToTop";
import TourProvider from "@/tour/TourProvider";
import { IS_NATIVE } from "@/native/useIsNative";

// Cada página se descarga cuando hace falta (en Android ya vienen todas dentro de la app).
// Así, quien abre la portada o el login no espera a los gráficos de Informes.
const Home = lazy(() => import("@/pages/Home"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Terms = lazy(() => import("@/pages/Terms"));
const Setup = lazy(() => import("@/pages/Setup"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Credit = lazy(() => import("@/pages/Credit"));
const Products = lazy(() => import("@/pages/Products"));
const Clients = lazy(() => import("@/pages/Clients"));
const Reports = lazy(() => import("@/pages/Reports"));
const Profile = lazy(() => import("@/pages/Profile"));
const Contact = lazy(() => import("@/pages/Contact"));
const PageNotFound = lazy(() => import("@/pages/PageNotFound"));
const AppShell = lazy(() => import("@/components/shell/AppShell"));
const MobileShell = lazy(() => import("@/native/MobileShell"));

// Portada para visitantes; panel para quien ya entró.
function IndexRoute() {
  const { isAuthenticated, isLoadingAuth, authError } = useAuth();
  if (isAuthenticated || (IS_NATIVE && authError)) return <Navigate to="/dashboard" replace />;
  if (isLoadingAuth) return <LoadingScreen />;
  // En la app Android no se muestra la página de marketing: se entra directo al login.
  return IS_NATIVE ? <Navigate to="/login" replace /> : <Home />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<IndexRoute />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/setup" element={<Setup />} />
        <Route element={<ProfileGate />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/credit" element={<Credit />} />
            <Route path="/products" element={<Products />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/contact" element={<Contact />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <QueryClientProvider client={queryClientInstance}>
            <Router basename={import.meta.env.BASE_URL}>
              <TourProvider>
                <ScrollToTop />
                <PageTitle />
                <ErrorBoundary>
                  <Suspense fallback={<LoadingScreen />}>
                    <AppRoutes />
                  </Suspense>
                </ErrorBoundary>
                {IS_NATIVE && (
                  <Suspense fallback={null}>
                    <MobileShell />
                  </Suspense>
                )}
              </TourProvider>
            </Router>
          </QueryClientProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
