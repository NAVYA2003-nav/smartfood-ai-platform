import { useSelector } from 'react-redux';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import useAuthBootstrap from './hooks/useAuthBootstrap';
import useSocket from './hooks/useSocket';
import Spinner from './components/common/Spinner';
import PageTransition from './components/common/PageTransition';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './components/dashboard/DashboardLayout';
import NgoDashboardLayout from './components/ngo/NgoDashboardLayout';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import DonorDashboard from './pages/donor/Dashboard';
import DonateFood from './pages/donor/DonateFood';
import MyDonations from './pages/donor/MyDonations';
import DonationDetail from './pages/donor/DonationDetail';
import Analytics from './pages/donor/Analytics';
import Notifications from './pages/donor/Notifications';
import Profile from './pages/donor/Profile';
import NgoDashboard from './pages/ngo/Dashboard';
import AvailableFood from './pages/ngo/AvailableFood';
import Requests from './pages/ngo/Requests';
import RequestDetail from './pages/ngo/RequestDetail';
import Volunteers from './pages/ngo/Volunteers';
import NgoAnalytics from './pages/ngo/Analytics';
import Heatmap from './pages/ngo/Heatmap';
import NgoNotifications from './pages/ngo/Notifications';
import NgoProfile from './pages/ngo/Profile';
import VolunteerDashboardLayout from './components/volunteer/VolunteerDashboardLayout';
import VolunteerDashboard from './pages/volunteer/Dashboard';
import VolunteerDeliveries from './pages/volunteer/Deliveries';
import VolunteerNavigation from './pages/volunteer/Navigation';
import VolunteerHistory from './pages/volunteer/History';
import VolunteerAnalytics from './pages/volunteer/Analytics';
import VolunteerProfile from './pages/volunteer/Profile';
import VolunteerNotifications from './pages/volunteer/Notifications';
import AdminDashboardLayout from './components/admin/AdminDashboardLayout';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminNgos from './pages/admin/Ngos';
import AdminVolunteers from './pages/admin/Volunteers';
import AdminDonations from './pages/admin/Donations';
import AdminDeliveries from './pages/admin/Deliveries';
import AdminLiveMap from './pages/admin/LiveMap';
import AdminAnalytics from './pages/admin/Analytics';
import AdminReports from './pages/admin/Reports';
import AdminAuditLogs from './pages/admin/AuditLogs';
import AdminSystemHealth from './pages/admin/SystemHealth';
import AdminAiCenter from './pages/admin/AiCenter';

const NotFound = () => (
  <PageTransition className="grid min-h-screen place-items-center bg-surface-light px-6 text-center dark:bg-surface-dark">
    <div>
      <p className="text-sm font-bold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-secondary-900 dark:text-white">Page not found</h1>
      <p className="mt-3 text-secondary-500 dark:text-slate-400">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="btn-primary mt-8 inline-flex">Back to home</Link>
    </div>
  </PageTransition>
);

const SplashScreen = () => (
  <div className="grid min-h-screen place-items-center bg-surface-light dark:bg-surface-dark">
    <div className="text-primary">
      <Spinner size={36} />
    </div>
  </div>
);

function App() {
  useAuthBootstrap();
  useSocket();
  const bootstrapped = useSelector((state) => state.auth.bootstrapped);
  const location = useLocation();

  if (!bootstrapped) {
    return <SplashScreen />;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />

        <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
          <Route path="/donor" element={<DashboardLayout />}>
            <Route index element={<DonorDashboard />} />
            <Route path="dashboard" element={<DonorDashboard />} />
            <Route path="donate" element={<DonateFood />} />
            <Route path="donations" element={<MyDonations />} />
            <Route path="donations/:id" element={<DonationDetail />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>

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
          </Route>
        </Route>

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
          </Route>
        </Route>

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
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="audit-logs" element={<AdminAuditLogs />} />
            <Route path="system-health" element={<AdminSystemHealth />} />
            <Route path="ai-center" element={<AdminAiCenter />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
}

export default App;
