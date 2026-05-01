import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { RequireAuth, RequireAdmin } from './components/RequireAuth';
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import InstructorPage from './pages/InstructorPage';
import PremiumInstructorPage from './pages/PremiumInstructorPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import RequestInstructorPage from './pages/RequestInstructorPage';
import AdminPage from './pages/AdminPage';
import DashboardPage from './pages/DashboardPage';
import ClaimPage from './pages/ClaimPage';
import PricingPage from './pages/PricingPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/browse" element={<BrowsePage />} />
        <Route path="/i/:slug" element={<InstructorPage />} />
        <Route path="/premium/:slug" element={<PremiumInstructorPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/request-instructor" element={<RequestInstructorPage />} />
        <Route path="/claim/:slug" element={<RequireAuth><ClaimPage /></RequireAuth>} />
        <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
