import { Link } from 'react-router-dom'
import BackLink from '../../components/BackLink.jsx'
import './payment.css'

function Choice({ to, label, description, children }) {
  return (
    <Link to={to} className="payment-choice" aria-label={label}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
      </span>
      <span className="payment-arrow" aria-hidden="true">›</span>
    </Link>
  )
}

export default function PaymentMenu() {
  return (
    <section className="page payment-menu">
      <BackLink />
      <h1>請求</h1>
      <h2>請求方法を選択</h2>
      <Choice to="/payment/individual" label="個人" description="ユーザーIDやリンクで請求する">
        <circle cx="16" cy="10" r="5" />
        <path d="M6 27v-2a10 8 0 0 1 20 0v2" />
      </Choice>
      <Choice to="/payment/groups" label="グループ" description="グループを作成・管理する">
        <circle cx="12" cy="10" r="5" />
        <path d="M3 27v-2a9 8 0 0 1 18 0v2M21 5a5 5 0 0 1 0 10m2 3q6 2 6 8" />
      </Choice>
    </section>
  )
}
