import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import AmountSelect from './AmountSelect.jsx'
import PartnerList from './PartnerList.jsx'

// かんたん送金で選べる金額（円）
const QUICK_AMOUNTS = [500, 1000, 2000, 3000, 5000, 10000]

// かんたん送金（金額と相手を選んで、送金確認画面へ進む）
// balance: 送金できるかのチェック用の残高（未取得なら null）、balanceError: 残高を取れなかったか
export default function QuickSend({ partners, balance, balanceError }) {
  const navigate = useNavigate()
  const [amount, setAmount] = useState(QUICK_AMOUNTS[0])
  const [partnerCode, setPartnerCode] = useState('') // 選んだ相手の users.user_code

  const partner = partners.find((p) => p.userCode === partnerCode)
  const balanceKnown = balance !== null
  const notEnough = balanceKnown && amount > balance
  const canSend = Boolean(partner) && balanceKnown && !notEnough

  const handleSend = () => {
    if (!canSend) return
    // 実際の送金（transfers への登録・残高の更新）は送金確認画面で行う
    navigate('/transfer/confirm', {
      state: {
        receiverUserCode: partner.userCode,
        receiverDisplayName: partner.displayName,
        amount,
      },
    })
  }

  let hint
  if (balanceError) hint = '残高を確認できないため送金できません'
  else if (!balanceKnown) hint = '残高を確認中…'
  else if (notEnough) hint = '残高が不足しています'
  else if (partner) hint = `${partner.displayName} さんへ ${formatYen(amount)}`
  else hint = '相手を選んでください'

  return (
    <div className="quick-send" role="group" aria-labelledby="quick-send-title">
      <h2 id="quick-send-title" className="quick-send__title">
        かんたん送金
      </h2>

      <div className="quick-send__body">
        <div>
          <AmountSelect amounts={QUICK_AMOUNTS} value={amount} onChange={setAmount} balance={balance} />

          <button type="button" className="button send-button" onClick={handleSend} disabled={!canSend}>
            送金する
          </button>

          <p className="quick-send__hint" aria-live="polite">
            {hint}
          </p>
        </div>

        <PartnerList partners={partners} selectedCode={partnerCode} onSelect={setPartnerCode} />
      </div>
    </div>
  )
}
