import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import BalancePage from './features/balance/BalancePage.jsx'
import ChargePage from './features/balance/ChargePage.jsx'
import BudgetPage from './features/budget/BudgetPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import NotificationsPage from './features/notification/NotificationsPage.jsx'
import TransferCompletePage from './features/transfer/TransferCompletePage.jsx'
import TransferConfirmPage from './features/transfer/TransferConfirmPage.jsx'
import TransferPage from './features/transfer/TransferPage.jsx'

// 画面とURLの対応表（全8画面 + 残高・チャージ・お知らせ）
export default function App() {
  return (
    <Routes>
      {/* 下部タブなしの画面 */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* ここから下は、ログインしている人だけが入れる（ログインしていなければログイン画面へ） */}
      <Route element={<RequireAuth />}>
        {/* 下部タブありの画面 */}
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/balance" element={<BalancePage />} />
          <Route path="/charge" element={<ChargePage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="/transfer" element={<TransferPage />} />
          <Route path="/transfer/confirm" element={<TransferConfirmPage />} />
          <Route path="/transfer/complete" element={<TransferCompletePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
