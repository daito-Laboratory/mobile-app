// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMe } from '../../api/authApi.js'
import BudgetAvatar from './BudgetAvatar.jsx'
import BudgetMeter from './BudgetMeter.jsx'
import HelpButton from './HelpButton.jsx'
import LimitForm from './LimitForm.jsx'
import { fetchBudget } from './budgetApi.js'
import { statusMessage } from './budgetText.js'
import { formatEn } from '../balance/formatEn.js'
import './budget.css'

// 「上限を更新しました」を出しておく時間（ミリ秒）
const TOAST_MS = 3000

// 使いすぎチェック画面（/budget）：今月の使用金額と、上限の設定
export default function BudgetPage() {
  const [budget, setBudget] = useState(null)
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [savedAt, setSavedAt] = useState(null) // 上限を更新した時刻。お知らせを消したら null

  useEffect(() => {
    fetchBudget()
      .then(setBudget)
      .catch((e) => setError(e.message))
    // 名前はアイコンに使うだけなので、取れなければアイコンを出さないだけにする
    fetchMe()
      .then((me) => setDisplayName(me.displayName))
      .catch(() => {})
  }, [])

  // 続けて更新したときは、最後の更新から数え直す
  useEffect(() => {
    if (savedAt === null) return undefined
    const timer = setTimeout(() => setSavedAt(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [savedAt])

  function handleSaved(nextBudget) {
    setBudget(nextBudget)
    setSavedAt(Date.now())
  }

  return (
    <section className="page">
      <h1>使いすぎチェック</h1>
      <Link className="history-back" to="/">
        ← ホームに戻る
      </Link>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!budget && !error && <p className="muted">読み込み中…</p>}

      {budget && (
        <>
          <div className="budget-summary">
            <div className="budget-summary__head">
              {displayName && <BudgetAvatar displayName={displayName} status={budget.status} showLabel={false} />}
              <div>
                <p className="muted">{Number(budget.month.slice(5))}月の使用金額</p>
                <p className="budget-summary__amount">
                  {formatEn(budget.spent)}
                  {budget.monthlyLimit !== null && (
                    <span className="budget-limit"> / {formatEn(budget.monthlyLimit)}</span>
                  )}
                </p>
              </div>
              <HelpButton
                label="使用金額の説明"
                controls="budget-help-text"
                open={helpOpen}
                onToggle={() => setHelpOpen(!helpOpen)}
              />
            </div>
            <BudgetMeter budget={budget} />
            <p className="budget-summary__message">{statusMessage(budget)}</p>
            <ul id="budget-help-text" className="budget-help-text" hidden={!helpOpen}>
              <li>今月、送金した金額の合計です。毎月1日に0円に戻ります。</li>
              <li>チャージと受け取った金額は含みません。</li>
              <li>アイコンは、上限の80%で黄色、上限に達すると赤になります。</li>
              <li>上限を超えても送金はできます。</li>
            </ul>
          </div>

          <LimitForm monthlyLimit={budget.monthlyLimit} onSaved={handleSaved} />
        </>
      )}

      {/* 読み上げソフトが変化に気づけるよう、枠は常に置いておき、中身だけを出し入れする */}
      <div className="budget-toast" role="status">
        {savedAt !== null && <span className="budget-toast__text">上限を更新しました</span>}
      </div>
    </section>
  )
}
