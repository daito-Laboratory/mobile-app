import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import BalancePage from './features/balance/BalancePage.jsx'
import ChargePage from './features/balance/ChargePage.jsx'
import PaymentPage from './features/payment/PaymentPage.jsx'
import PaymentMenu, { IndividualPaymentMenu, SentRequestsPage } from './features/payment/PaymentMenu.jsx'
import PaymentLinkPage from './features/payment-link/PaymentLinkPage.jsx'
import CreatePaymentLinkPage from './features/payment-link/CreatePaymentLinkPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import GroupsPage from './features/groups/GroupsPage.jsx'
import SplitListPage from './features/split/SplitListPage.jsx'
import SplitPage from './features/split/SplitPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import DemoSmsPage from './pages/DemoSmsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import NotificationsPage from './features/notification/NotificationsPage.jsx'
import TransferCompletePage from './features/transfer/TransferCompletePage.jsx'
import TransferConfirmPage from './features/transfer/TransferConfirmPage.jsx'
import TransferPage from './features/transfer/TransferPage.jsx'

// 画面とURLの対応表
export default function App() {
  return (
    <Routes>
      {/* 共通の枠を使わない画面 */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/password/forgot" element={<ForgotPasswordPage />} />
      <Route path="/password/reset" element={<ResetPasswordPage />} />
      <Route path="/demo-sms" element={<DemoSmsPage />} />

      {/* ここから下は、ログインしている人だけが入れる（ログインしていなければログイン画面へ） */}
      <Route element={<RequireAuth />}>
        {/* 共通の枠の画面。下部タブは、ホームと、送金・請求・履歴とその中の画面にだけ出す（Layout.jsx） */}
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/balance" element={<BalancePage />} />
          <Route path="/charge" element={<ChargePage />} />
          <Route path="/transfer" element={<TransferPage />} />
          <Route path="/transfer/confirm" element={<TransferConfirmPage />} />
          <Route path="/transfer/complete" element={<TransferCompletePage />} />
          <Route path="/payment" element={<PaymentMenu />} />
          <Route path="/payment/method" element={<IndividualPaymentMenu />} />
          <Route path="/payment/individual" element={<PaymentPage />} />
          <Route path="/payment/sent" element={<SentRequestsPage />} />
          <Route path="/payment/link" element={<CreatePaymentLinkPage />} />
          <Route path="/payment/groups" element={<GroupsPage />} />
          <Route path="/payment/groups/:groupId/splits" element={<SplitListPage />} />
          <Route path="/payment/splits/:id" element={<SplitPage />} />
          {/* 請求リンクを開いた画面。ログインしていなければ、新規登録のあとにここへ戻る */}
          <Route path="/pay/:id" element={<PaymentLinkPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/groups" element={<Navigate to="/payment/groups" replace />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
