import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import ShellFooter from "@/components/shell/ShellFooter";
import Spine from "@/components/shell/Spine";
import TabBar from "@/components/shell/TabBar";
import TopBar from "@/components/shell/TopBar";
import ErrorBoundary from "@/components/ErrorBoundary";
import { PageSkeleton } from "@/components/shared/Skeleton";
import { IS_NATIVE } from "@/native/useIsNative";
import { useMediaQuery } from "@/lib/useMediaQuery";

// Armazón de las pantallas privadas: el menú se queda y solo cambia la página.
// En Android el menú lo pone src/native/MobileShell.jsx; aquí va solo el contenido.
export default function AppShell() {
  const { pathname } = useLocation();
  const desktop = useMediaQuery("(min-width: 1024px)");
  // key: cada pantalla empieza de cero (posición del foco y, en Android, su entrada)
  const page = (
    <main key={pathname} className="flex-1 outline-none">
      <div className="shell-page">
        <ErrorBoundary inside>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </div>
    </main>
  );
  if (IS_NATIVE) return <div className="shell">{page}</div>;
  return (
    <div className={`shell ${desktop ? "" : "has-tabbar"}`}>
      {desktop ? <Spine /> : <TopBar />}
      <div className="shell-body">
        {page}
        <ShellFooter />
      </div>
      {!desktop && <TabBar />}
    </div>
  );
}
