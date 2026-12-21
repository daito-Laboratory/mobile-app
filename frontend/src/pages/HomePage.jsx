import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchHome } from '../api/homeApi.js'
import { formatYen } from '../utils/format.js'
import './HomePage.css'

// かんたん送金で選べる金額（円）
const QUICK_AMOUNTS = [500, 1000, 2000, 3000, 5000, 10000]

// ホーム（残高）画面
export default function HomePage() {
  const navigate = useNavigate()
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  const [amount, setAmount] = useState(QUICK_AMOUNTS[0])
  const [partnerCode, setPartnerCode] = useState('') // 選んだ相手の users.user_code

  useEffect(() => {
    let ignore = false
    fetchHome()
      .then((data) => {
        if (!ignore) setHome(data)
      })
      .catch((e) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [])

  if (error) return <p className="page home-message home-message--error">{error}</p>
  if (!home) return <p className="page home-message">読み込み中…</p>

  const partner = home.frequentPartners.find((p) => p.userCode === partnerCode)
  const notEnough = amount > home.balance

  const handleSend = () => {
    if (!partner || notEnough) return
    // 実際の送金（transfers への登録・残高の更新）は送金確認画面で行う
    navigate('/transfer/confirm', {
      state: {
        receiverUserCode: partner.userCode,
        receiverDisplayName: partner.displayName,
        amount,
      },
    })
  }

  return (
    <section className="page home">
      <header className="home-header">
        <p className="home-greeting">{home.user.displayName} さん</p>
        <Link to="/settings" className="home-settings" aria-label="設定">
          <SettingsIcon />
        </Link>
      </header>

      <div className="balance-card" role="group" aria-labelledby="balance-label">
        <p id="balance-label" className="balance-card__label">
          残高
        </p>
        <p className="balance-card__amount">
          <span className="balance-card__yen">¥</span>
          {formatYen(home.balance)}
        </p>
        <p className="balance-card__id">ID: {home.user.userCode}</p>
      </div>

      <div className="quick-send" role="group" aria-labelledby="quick-send-title">
        <h2 id="quick-send-title" className="quick-send__title">
          かんたん送金
        </h2>

        <div className="quick-send__body">
          <div>
            <label htmlFor="quick-amount" className="field-label">
              金額
            </label>
            <select
              id="quick-amount"
              className="amount-select"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            >
              {QUICK_AMOUNTS.map((a) => (
                <option key={a} value={a} disabled={a > home.balance}>
                  ¥{formatYen(a)}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="button send-button"
              onClick={handleSend}
              disabled={!partner || notEnough}
            >
              送金する
            </button>

            <p className="quick-send__hint" aria-live="polite">
              {notEnough
                ? '残高が足りません'
                : partner
                  ? `${partner.displayName} さんへ ¥${formatYen(amount)}`
                  : '相手を選んでください'}
            </p>
          </div>

          <div>
            <p className="field-label" id="partner-label">
              よく取引する相手
            </p>
            {home.frequentPartners.length === 0 ? (
              <p className="partner-empty">まだ取引がありません</p>
            ) : (
              <ul className="partner-list" role="radiogroup" aria-labelledby="partner-label">
                {home.frequentPartners.map((p) => {
                  const selected = p.userCode === partnerCode
                  return (
                    <li key={p.userId}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={'partner' + (selected ? ' is-selected' : '')}
                        onClick={() => setPartnerCode(selected ? '' : p.userCode)}
                      >
                        <span className="partner__avatar" aria-hidden="true">
                          {p.displayName.charAt(0)}
                        </span>
                        <span className="partner__text">
                          <span className="partner__name">{p.displayName}</span>
                          <span className="partner__code">@{p.userCode}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function SettingsIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
}
