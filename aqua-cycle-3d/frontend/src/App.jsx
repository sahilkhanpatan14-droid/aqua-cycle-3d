import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { GuestRoute, ProtectedRoute } from "./components/AuthGuards";
import ScrollToTop from "./components/ScrollToTop";
import AppLayout from "./layouts/AppLayout";
import PageLoader from "./components/Loader";
import HomePage from "./pages/HomePage";
import WaterBackground from "./three/WaterBackground";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const SamplesPage = lazy(() => import("./pages/SamplesPage"));
const TreatmentPage = lazy(() => import("./pages/TreatmentPage"));
const QualityPage = lazy(() => import("./pages/QualityPage"));
const DecisionPage = lazy(() => import("./pages/DecisionPage"));
const IrrigationPage = lazy(() => import("./pages/IrrigationPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <WaterBackground />
      <div className="relative z-10">
        <Suspense fallback={<div className="container-page"><PageLoader /></div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route path="/about" element={<AboutPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="samples" element={<SamplesPage />} />
                <Route path="treatment" element={<TreatmentPage />} />
                <Route path="treatment/:sessionId" element={<TreatmentPage />} />
                <Route path="quality" element={<QualityPage />} />
                <Route path="quality/:sessionId" element={<QualityPage />} />
                <Route path="decision" element={<DecisionPage />} />
                <Route path="decision/:sessionId" element={<DecisionPage />} />
                <Route path="irrigation" element={<IrrigationPage />} />
                <Route path="irrigation/:sessionId" element={<IrrigationPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="about" element={<AboutPage />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>
    </>
  );
}
