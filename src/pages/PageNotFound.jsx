import { useLocation } from 'react-router-dom';
import { base44 } from "@/api/authClient";
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from "@/contexts/LanguageContext";
import { withBase } from "@/lib/withBase";

export default function PageNotFound({}) {
    const { t } = useLanguage();
    const location = useLocation();
    const pageName = location.pathname.substring(1);

    const { data: authData, isFetched } = useQuery({
        queryKey: ['user'],
        queryFn: async () => {
            try {
                const user = await base44.auth.me();
                return { user, isAuthenticated: true };
            } catch (error) {
                return { user: null, isAuthenticated: false };
            }
        }
    });
    
    return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: "var(--page-bg)" }}>
            <div className="max-w-md w-full">
                <div className="text-center space-y-6">
                    {/* 404 Error Code */}
                    <div className="space-y-2">
                        <h1 className="text-7xl font-bold fx-num" style={{ color: "var(--fiao-brand-text)" }}>404</h1>
                        <div className="h-1 w-16 mx-auto" style={{ backgroundColor: "var(--fiao-brand-accent)" }}></div>
                    </div>
                    {/* Main Message */}
                    <div className="space-y-3">
                        <h2 className="fx-h2" style={{ color: "var(--text)" }}>{t("Page Not Found")}</h2>
                        <p className="leading-relaxed" style={{ color: "var(--text-muted)" }}>
                            {t("The page")} <span className="font-semibold" style={{ color: "var(--text)" }}>&quot;{pageName}&quot;</span> {t("could not be found in this application.")}
                        </p>
                    </div>
                    {/* Admin Note */}
                    {isFetched && authData.isAuthenticated && authData.user?.role === 'admin' && (
                        <div className="mt-8 p-4 bg-slate-100 rounded-lg border border-slate-200">
                            <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center mt-0.5"><div className="w-2 h-2 rounded-full bg-orange-400"></div></div>
                                <div className="text-left space-y-1">
                                    <p className="text-sm font-medium text-slate-700">{t("Admin Note")}</p>
                                    <p className="text-sm text-slate-600 leading-relaxed">{t("This could mean that the AI hasn't implemented this page yet. Ask it to implement it in the chat.")}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="pt-6">
                        <button onClick={() => window.location.href = withBase('/')} className="fx-btn fx-btn--secondary">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1-1h-3m-6 0h6" /></svg>
                            {t("Go Home")}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
