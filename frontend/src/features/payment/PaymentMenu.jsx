import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader.jsx'
import SentRequestList from './SentRequestList.jsx'
import './payment.css'

function Choice({ to, label, children }) {
  return (
    <Link to={to} className="payment-choice" aria-label={label}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
      <strong>{label}</strong>
      <span className="payment-arrow" aria-hidden="true">›</span>
    </Link>
  )
}

export default function PaymentMenu() {
  return (
    <section className="page payment-menu">
      <h1>請求</h1>
      <h2>請求先を選択</h2>
      <Choice to="/payment/method" label="個人">
        <circle cx="16" cy="10" r="5" />
        <path d="M6 27v-2a10 8 0 0 1 20 0v2" />
      </Choice>
      <Choice to="/payment/groups" label="グループ">
        <circle cx="12" cy="10" r="5" />
        <path d="M3 27v-2a9 8 0 0 1 18 0v2M21 5a5 5 0 0 1 0 10m2 3q6 2 6 8" />
      </Choice>
      {/* 送った請求（個人・グループの割り勘・請求リンク）と、支払われたか。送金画面の「請求一覧」と同じ形のボタン */}
      <Link to="/payment/sent" className="button button-outline payment-menu__sent">送った請求</Link>
    </section>
  )
}

export function IndividualPaymentMenu() {
  return (
    <section className="page payment-menu">
      <PageHeader title="個人への請求" backTo="/payment" backLabel="請求先の選択に戻る" />
      <h2>請求方法を選択</h2>
      <Choice to="/payment/individual" label="IDと金額を入力">
        <rect x="3" y="6" width="26" height="20" rx="3" />
        <circle cx="11" cy="14" r="3" />
        <path d="M6 22a5 4 0 0 1 10 0M20 13h5m-5 6h5" />
      </Choice>
      <Choice to="/payment/link" label="リンクで請求">
        <path d="M13 19a6 6 0 0 0 8 0l6-6a6 6 0 0 0-8-8l-4 4" />
        <path d="M19 13a6 6 0 0 0-8 0l-6 6a6 6 0 0 0 8 8l4-4" />
      </Choice>
    </section>
  )
}

// 送った請求の一覧（docs/payment-request.md の「送った請求を見る」）
export function SentRequestsPage() {
  return (
    <section className="page">
      <PageHeader title="送った請求" backTo="/payment" backLabel="請求先の選択に戻る" />
      <SentRequestList />
    </section>
  )
}
