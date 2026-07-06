import { lazy, Suspense } from 'react';
import { useSelector } from 'react-redux';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import useAuthBootstrap from './hooks/useAuthBootstrap';
import Spinner from './components/common/Spinner';
import PageTransition from './components/common/PageTransition';
import ProtectedRoute from './components/common/ProtectedRoute';

/* ── Eagerly loaded (above-the-fold critical path) ─────────────── */
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

/* ── Lazy-loaded layouts ──────────────────────────────────────── */
const DashboardLayout      = lazy(() => import('./components/dashboard/DashboardLayout'));
const NgoDashboardLayout   = lazy(() => import('./components/ngo/NgoDashboardLayout'));
const VolunteerDashboardLayout = lazy(() => import('./components/volunteer/VolunteerDashboardLayout'));
const AdminDashboardLayout = lazy(() => import('./components/admin/AdminDashboardLayout'));

/* ── Auth pages (lazy) ─────────────────────────────────────────── */
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword  = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail    = lazy(() => import('./pages/auth/VerifyEmail'));

/* ── Donor pages ──────────────────────────────────────────────── */
const DonorDashboard = lazy(() => import('./pages/donor/Dashboard'));
const DonateFood     = lazy(() => import('./pages/donor/DonateFood'));
const MyDonations    = lazy(() => import('./pages/donor/MyDonations'));
const DonationDetail = lazy(() => import('./pages/donor/DonationDetail'));
const DonorAnalytics = lazy(() => import('./pages/donor/Analytics'));
const DonorNotifications = lazy(() => import('./pages/donor/Notifications'));
const DonorProfile   = lazy(() => import('./pages/donor/Profile'));
const DonorNgos       = lazy(() => import('./pages/donor/Ngos'));
const DonorRecurringDonations = lazy(() => import('./pages/donor/RecurringDonations'));

/* ── NGO pages ────────────────────────────────────────────────── */
const NgoDashboard     = lazy(() => import('./pages/ngo/Dashboard'));
const AvailableFood    = lazy(() => import('./pages/ngo/AvailableFood'));
const Requests         = lazy(() => import('./pages/ngo/Requests'));
const RequestDetail    = lazy(() => import('./pages/ngo/RequestDetail'));
const Volunteers       = lazy(() => import('./pages/ngo/Volunteers'));
const NgoAnalytics     = lazy(() => import('./pages/ngo/Analytics'));
const Heatmap          = lazy(() => import('./pages/ngo/Heatmap'));
const NgoNotifications = lazy(() => import('./pages/ngo/Notifications'));
const NgoProfile       = lazy(() => import('./pages/ngo/Profile'));

/* ── Volunteer pages ──────────────────────────────────────────── */
const VolunteerDashboard      = lazy(() => import('./pages/volunteer/Dashboard'));
const VolunteerDeliveries     = lazy(() => import('./pages/volunteer/Deliveries'));
const VolunteerNavigation     = lazy(() => import('./pages/volunteer/Navigation'));
const VolunteerHistory        = lazy(() => import('./pages/volunteer/History'));
const VolunteerAnalytics      = lazy(() => import('./pages/volunteer/Analytics'));
const VolunteerProfile        = lazy(() => import('./pages/volunteer/Profile'));
const VolunteerNotifications  = lazy(() => import('./pages/volunteer/Notifications'));

/* ── Admin pages ──────────────────────────────────────────────── */
const AdminDashboard   = lazy(() => import('./pages/admin/Dashboard'));
const AdminUsers       = lazy(() => import('./pages/admin/Users'));
const AdminNgos        = lazy(() => import('./pages/admin/Ngos'));
const AdminVolunteers  = lazy(() => import('./pages/admin/Volunteers'));
const AdminDonations   = lazy(() => import('./pages/admin/Donations'));
const AdminDeliveries  = lazy(() => import('./pages/admin/Deliveries'));
const AdminLiveMap     = lazy(() => import('./pages/admin/LiveMap'));
const AdminCommandCenter = lazy(() => import('./pages/admin/CommandCenter'));
const AdminAnalytics   = lazy(() => import('./pages/admin/Analytics'));
const AdminReports     = lazy(() => import('./pages/admin/Reports'));
const AdminAuditLogs   = lazy(() => import('./pages/admin/AuditLogs'));
const AdminErrorLogs   = lazy(() => import('./pages/admin/ErrorLogs'));
const AdminSystemHealth = lazy(() => import('./pages/admin/SystemHealth'));
const AdminAiCenter    = lazy(() => import('./pages/admin/AiCenter'));

/* ── Module-9 pages ───────────────────────────────────────────── */
const DonateMoney = lazy(() => import('./pages/payments/DonateMoney'));
const CertificateDownload = lazy(() => import('./pages/certificates/CertificateDownload'));

/* ── Module-11 pages ──────────────────────────────────────────── */
const AdminImportCenter = lazy(() => import('./pages/admin/ImportCenter'));

/* ── Module-14 pages ──────────────────────────────────────────── */
const Impact = lazy(() => import('./pages/Impact'));
const DownloadApp = lazy(() => import('./pages/DownloadApp'));

/* ── Phase 2 pages ────────────────────────────────────────────── */
const Leaderboard      = lazy(() => import('./pages/Leaderboard'));
const DonorRewards     = lazy(() => import('./pages/donor/DonorRewards'));
const VolunteerRewards = lazy(() => import('./pages/volunteer/VolunteerRewards'));
const Search           = lazy(() => import('./pages/Search'));
const QrScanPage       = lazy(() => import('./pages/volunteer/QrScanPage'));

/* ── Always-visible widgets ───────────────────────────────────── */
import ChatBot from './components/common/ChatBot';
import LocationTracker from './components/common/LocationTracker';
import UpdateToast from './components/common/UpdateToast';
import InstallPrompt from './components/common/InstallPrompt';
import RewardToast from './components/common/RewardToast';

/* ─────────────────────────────────────────────────────────────── */
const PageLoader = () => (
  <div className="grid min-h-[60vh] place-items-center">
    <Spinner size={32} />
  </div>
);

const NotFound = () => {
  const { t } = useTranslation();
  return (
  <PageTransition className="grid min-h-screen place-items-center bg-surface-light px-6 text-center dark:bg-surface-dark">
    <div>
      <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10">
        <span className="text-5xl">🍽️</span>
      </div>
      <p className="text-sm font-bold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-secondary-900 dark:text-white">{t('errors.notFoundHeading')}</h1>
      <p className="mt-3 text-secondary-500 dark:text-slate-400">
        {t('errors.notFoundHint')}
      </p>
      <Link to="/" className="btn-primary mt-8 inline-flex">{t('common.backToHome')}</Link>
    </div>
  </PageTransition>
  );
};

const SplashScreen = () => (
  <div className="grid min-h-screen place-items-center bg-surface-light dark:bg-surface-dark">
    <div className="flex flex-col items-center gap-4">
      <div className="h-16 w-16 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-glow">
        <span className="text-3xl">🍱</span>
      </div>
      <div className="text-primary"><Spinner size={28} /></div>
    </div>
  </div>
);

function App() {
  useAuthBootstrap();
  const bootstrapped = useSelector((state) => state.auth.bootstrapped);
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();

  if (!bootstrapped) return <SplashScreen />;

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <AnimatePresence mode="wait" initial={false}>
          <Routes location={location} key={location.pathname}>
            {/* ── Public ────────────────────────────────────────── */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/donate-money" element={<DonateMoney />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/download-app" element={<DownloadApp />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/search" element={<Search />} />

            {/* ── Donor ─────────────────────────────────────────── */}
            <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
              <Route path="/donor" element={<DashboardLayout />}>
                <Route index element={<DonorDashboard />} />
                <Route path="dashboard" element={<DonorDashboard />} />
                <Route path="donate" element={<DonateFood />} />
                <Route path="donations" element={<MyDonations />} />
                <Route path="donations/:id" element={<DonationDetail />} />
                <Route path="ngos" element={<DonorNgos />} />
                <Route path="schedule" element={<DonorRecurringDonations />} />
                <Route path="analytics" element={<DonorAnalytics />} />
                <Route path="notifications" element={<DonorNotifications />} />
                <Route path="profile" element={<DonorProfile />} />
                <Route path="certificates" element={<CertificateDownload />} />
                <Route path="rewards" element={<DonorRewards />} />
              </Route>
            </Route>

            {/* ── NGO ───────────────────────────────────────────── */}
            <Route element={<ProtectedRoute allowedRoles={['ngo']} />}>
              <Route path="/ngo" element={<NgoDashboardLayout />}>
                <Route index element={<NgoDashboard />} />
                <Route path="dashboard" element={<NgoDashboard />} />
                <Route path="available-food" element={<AvailableFood />} />
                <Route path="requests" element={<Requests />} />
                <Route path="requests/:id" element={<RequestDetail />} />
                <Route path="volunteers" element={<Volunteers />} />
                <Route path="analytics" element={<NgoAnalytics />} />
                <Route path="heatmap" element={<Heatmap />} />
                <Route path="notifications" element={<NgoNotifications />} />
                <Route path="profile" element={<NgoProfile />} />
                <Route path="certificates" element={<CertificateDownload />} />
                <Route path="scan" element={<QrScanPage scanType="delivery" />} />
              </Route>
            </Route>

            {/* ── Volunteer ─────────────────────────────────────── */}
            <Route element={<ProtectedRoute allowedRoles={['volunteer']} />}>
              <Route path="/volunteer" element={<VolunteerDashboardLayout />}>
                <Route index element={<VolunteerDashboard />} />
                <Route path="dashboard" element={<VolunteerDashboard />} />
                <Route path="deliveries" element={<VolunteerDeliveries />} />
                <Route path="navigation" element={<VolunteerNavigation />} />
                <Route path="history" element={<VolunteerHistory />} />
                <Route path="analytics" element={<VolunteerAnalytics />} />
                <Route path="notifications" element={<VolunteerNotifications />} />
                <Route path="profile" element={<VolunteerProfile />} />
                <Route path="certificates" element={<CertificateDownload />} />
                <Route path="rewards" element={<VolunteerRewards />} />
                <Route path="scan" element={<QrScanPage />} />
              </Route>
            </Route>

            {/* ── Admin ─────────────────────────────────────────── */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminDashboardLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="ngos" element={<AdminNgos />} />
                <Route path="volunteers" element={<AdminVolunteers />} />
                <Route path="donations" element={<AdminDonations />} />
                <Route path="deliveries" element={<AdminDeliveries />} />
                <Route path="live-map" element={<AdminLiveMap />} />
                <Route path="command-center" element={<AdminCommandCenter />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
                <Route path="error-logs" element={<AdminErrorLogs />} />
                <Route path="system-health" element={<AdminSystemHealth />} />
                <Route path="ai-center" element={<AdminAiCenter />} />
                <Route path="import" element={<AdminImportCenter />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </Suspense>

      {/* GPS location tracker — runs silently every 30 s for all logged-in users */}
      {user && <LocationTracker />}

      {/* Floating chatbot — visible to authenticated users */}
      {user && <ChatBot />}

      {/* PWA — update + install prompts (visible to everyone) */}
      <UpdateToast />
      <InstallPrompt />

      {/* Phase 2 — reward toast (authenticated users) */}
      {user && <RewardToast />}
    </>
  );
}

export default App;
