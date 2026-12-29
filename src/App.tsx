import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense } from "react";
import { lazyPage } from "./lib/lazyPage";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "./hooks/ThemeProvider";
import { useSmoothScroll, useMomentumScroll } from "./hooks/useSmoothScroll";
import { useZoom } from "./hooks/useZoom";
import { useAutoSync } from "./hooks/useAutoSync";
import LocalStorageWatcher from "./services/LocalStorageWatcher";
import "./utils/testSupabaseIntegration";
import "./utils/initSupabaseTables";
import "./utils/testSupabaseFinal";
import "./utils/testSignUp";
import "./utils/cleanupLocalStorage";
import ProtectedRoute from "./components/ProtectedRoute";
import { SeoManager } from "./components/SeoManager";
import { CookieConsentBanner } from "./components/CookieConsentBanner";
import { VercelAnalyticsGate } from "./components/VercelAnalyticsGate";
// Eager landing: LCP hero must exist in the first paint tree (not after a lazy chunk).
import LandingPage from "./pages/LandingPage";

// Terminal / secondary routes stay code-split so marketing HTML doesn't pull the desk bundle.
const Dashboard = lazyPage(() => import("./pages/Dashboard"));
const Exposures = lazyPage(() => import("./pages/Exposures"));
const HedgingInstruments = lazyPage(() => import("./pages/HedgingInstruments"));
const HedgingInstrumentDetail = lazyPage(() => import("./pages/HedgingInstrumentDetail"));
const RiskAnalysis = lazyPage(() => import("./pages/RiskAnalysis"));
const PositionMonitor = lazyPage(() => import("./pages/PositionMonitor"));
const StrategyBuilder = lazyPage(() => import("./pages/StrategyBuilder"));
const Pricers = lazyPage(() => import("./pages/Pricers"));
const Reports = lazyPage(() => import("./pages/Reports"));
const CommodityMarket = lazyPage(() => import("./pages/CommodityMarket"));
const MarketNews = lazyPage(() => import("./pages/MarketNews"));
const EconomicCalendar = lazyPage(() => import("./pages/EconomicCalendar"));
const AdvancedChart = lazyPage(() => import("./pages/AdvancedChart"));
const UserManagement = lazyPage(() => import("./pages/UserManagement"));
const Settings = lazyPage(() => import("./pages/Settings"));
const DatabaseSync = lazyPage(() => import("./pages/DatabaseSync"));
const RegressionAnalysis = lazyPage(() => import("./pages/RegressionAnalysis"));
const RateExplorer = lazyPage(() => import("./pages/RateExplorer"));
const HedgeHelper = lazyPage(() => import("./pages/HedgeHelper"));
const TickerPeekPro = lazyPage(() => import("./pages/TickerPeekPro"));
const DatabentoTerminal = lazyPage(() => import("./pages/DatabentoTerminal"));
const IntelWorkspace = lazyPage(() => import("./pages/IntelWorkspace"));
const IntelPanelPage = lazyPage(() => import("./pages/IntelPanelPage"));
const WorldMap = lazyPage(() => import("./pages/WorldMap"));
const CommodityNews = lazyPage(() => import("./pages/CommodityNews"));
const RequestAccess = lazyPage(() => import("./pages/RequestAccess"));
const SolutionPage = lazyPage(() => import("./pages/SolutionPage"));
const BlogIndex = lazyPage(() => import("./pages/BlogIndex"));
const BlogArticle = lazyPage(() => import("./pages/BlogArticle"));
const CommodityPrices = lazyPage(() => import("./pages/CommodityPrices"));
const CommercialLandingPage = lazyPage(() => import("./pages/CommercialLandingPage"));
const FeaturePage = lazyPage(() => import("./pages/FeaturePage"));
const PressPage = lazyPage(() => import("./pages/PressPage"));
const Privacy = lazyPage(() => import("./pages/Privacy"));
const Cookies = lazyPage(() => import("./pages/Cookies"));
const Terms = lazyPage(() => import("./pages/Terms"));
const Disclosure = lazyPage(() => import("./pages/Disclosure"));
const SupabaseLogin = lazyPage(() => import("./pages/SupabaseLogin"));
const AuthCallback = lazyPage(() => import("./pages/AuthCallback"));
const NotFound = lazyPage(() => import("./pages/NotFound"));

// Theme toggle component
import { ThemeToggle } from "./components/ui/theme-toggle";

const queryClient = new QueryClient();

/** Neutral dark placeholder while a route chunk loads (matches landing/terminal background). */
function RouteFallback() {
  return <div className="min-h-screen bg-[#0c1322]" aria-busy="true" />;
}

/** Theme switcher only inside the signed-in terminal — not on marketing/auth pages. */
const APP_THEME_PREFIXES = [
  "/dashboard",
  "/exposures",
  "/hedging",
  "/risk-analysis",
  "/strategy-builder",
  "/pricers",
  "/positions",
  "/reports",
  "/commodity-market",
  "/intel-workspace",
  "/world-map",
  "/commodity-news",
  "/market-news",
  "/economic-calendar",
  "/advanced-chart",
  "/users",
  "/database-sync",
  "/settings",
  "/regression-analysis",
  "/rate-explorer",
  "/hedge-helper",
  "/ticker-peek-pro",
  "/databento-terminal",
  "/saved",
] as const;

function ThemeToggleDock() {
  const { pathname } = useLocation();
  const show = APP_THEME_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (!show) return null;
  return (
    <div className="fixed top-4 right-4 z-50">
      <ThemeToggle />
    </div>
  );
}

const App = () => {
  // Initialiser les hooks de scroll fluide
  useSmoothScroll();
  useMomentumScroll();
  
  // Initialiser le zoom
  useZoom();
  
  // Initialiser la synchronisation automatique
  useAutoSync();
  
  // Initialiser la surveillance du localStorage
  LocalStorageWatcher.getInstance();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
          <SeoManager />
          <ThemeToggleDock />
          <CookieConsentBanner />
          <VercelAnalyticsGate />
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Landing Page - Page par défaut */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/request-access" element={<RequestAccess />} />
            <Route path="/solutions/:slug" element={<SolutionPage />} />
            <Route path="/blog" element={<BlogIndex />} />
            <Route path="/blog/:slug" element={<BlogArticle />} />
            <Route path="/commodity-prices" element={<CommodityPrices />} />
            <Route path="/commodity-pricers" element={<Navigate to="/commodity-prices" replace />} />
            <Route path="/commodity-hedging-software" element={<CommercialLandingPage />} />
            <Route path="/commodity-risk-management-software" element={<CommercialLandingPage />} />
            <Route path="/commodity-pricing-software" element={<CommercialLandingPage />} />
            <Route path="/oil-hedging-software" element={<CommercialLandingPage />} />
            <Route path="/metals-hedging" element={<CommercialLandingPage />} />
            <Route path="/agricultural-hedging" element={<CommercialLandingPage />} />
            <Route path="/features/:slug" element={<FeaturePage />} />
            <Route path="/press" element={<PressPage />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/cookies" element={<Cookies />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/disclosure" element={<Disclosure />} />
            
            {/* Authentication */}
            <Route path="/login" element={<SupabaseLogin />} />
            <Route path="/supabase-login" element={<SupabaseLogin />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            
            {/* Commodity Risk Management Routes */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/exposures" element={<ProtectedRoute><Exposures /></ProtectedRoute>} />
            <Route path="/hedging" element={<ProtectedRoute><HedgingInstruments /></ProtectedRoute>} />
            <Route path="/hedging/instrument/:instrumentId" element={<ProtectedRoute><HedgingInstrumentDetail /></ProtectedRoute>} />
            <Route path="/risk-analysis" element={<ProtectedRoute><RiskAnalysis /></ProtectedRoute>} />
            
            {/* Strategy Builder and Advanced Features */}
            <Route path="/strategy-builder" element={<ProtectedRoute><StrategyBuilder /></ProtectedRoute>} />
            <Route path="/pricers" element={<ProtectedRoute><Pricers /></ProtectedRoute>} />
            <Route path="/positions" element={<ProtectedRoute><PositionMonitor /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="/commodity-market" element={<ProtectedRoute><CommodityMarket /></ProtectedRoute>} />
            <Route path="/intel-workspace" element={<ProtectedRoute><IntelWorkspace /></ProtectedRoute>} />
            <Route path="/intel-workspace/panel/:panelId" element={<ProtectedRoute><IntelPanelPage /></ProtectedRoute>} />
            <Route path="/world-map" element={<ProtectedRoute><WorldMap /></ProtectedRoute>} />
            <Route path="/commodity-news" element={<ProtectedRoute><CommodityNews /></ProtectedRoute>} />
            <Route path="/market-news" element={<ProtectedRoute><MarketNews /></ProtectedRoute>} />
            <Route path="/economic-calendar" element={<ProtectedRoute><EconomicCalendar /></ProtectedRoute>} />
            <Route path="/advanced-chart" element={<ProtectedRoute><AdvancedChart /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
            <Route path="/database-sync" element={<ProtectedRoute><DatabaseSync /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/regression-analysis" element={<ProtectedRoute><RegressionAnalysis /></ProtectedRoute>} />
            <Route path="/rate-explorer" element={<ProtectedRoute><RateExplorer /></ProtectedRoute>} />
            <Route path="/hedge-helper" element={<ProtectedRoute><HedgeHelper /></ProtectedRoute>} />
            <Route path="/ticker-peek-pro" element={<ProtectedRoute><TickerPeekPro /></ProtectedRoute>} />
            <Route path="/databento-terminal" element={<ProtectedRoute><DatabentoTerminal /></ProtectedRoute>} />
            
            {/* Legacy routes - redirect /saved to /reports */}
            <Route path="/saved" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </Router>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
