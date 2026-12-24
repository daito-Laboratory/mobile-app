import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MAX_TRANSFER_AMOUNT } from '../../features/transfer/transferApi.js'
import { formatYen } from '../../utils/format.js'
import AmountSelect from './AmountSelect.jsx'
import PartnerSelect from './PartnerSelect.jsx'

// かんたん送金で選べる金額（円）
const QUICK_AMOUNTS = [500, 1000, 2000, 3000, 5000, 10000]

// かんたん送金（金額と相手を選んで、送金確認画面へ進む）
// partners: 選べる相手（未取得なら undefined）、partnersError: 相手を取れなかったか
// balance: 送金できるかのチェック用の残高（未取得なら null）、balanceError: 残高を取れなかったか
export default function QuickSend({ partners, partnersError, balance, balanceError }) {
  const navigate = useNavigate()
  const [amountText, setAmount] = useState(String(QUICK_AMOUNTS[0]))
  const [partnerCode, setPartnerCode] = useState('') // 選んだ相手の users.user_code
  const [error, setError] = useState('') // 「送金する」を押したときだけ出す

  const partner = partners?.find((p) => p.userCode === partnerCode)

  const checkingBalance = balance === null && !balanceError // 残高が届くまでは送金ボタンを押せない

  const changeAmount = (value) => {
    setAmount(value)
    setError('')
  }
  const changePartner = (value) => {
    setPartnerCode(value)
    setError('')
  }

  const handleSend = () => {
    if (!partner) return
    const amount = Number(amountText)
    if (!/^\d+$/.test(amountText) || amount < 1 || amount > MAX_TRANSFER_AMOUNT) {
      return setError(`金額は1円〜${formatYen(MAX_TRANSFER_AMOUNT)}の整数で入力してください`)
    }
    // 残高が足りるかは、押したときに確かめて知らせる
    if (balanceError) return setError('残高を確認できないため送金できません')
    if (amount > balance) return setError('残高が足りません')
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
    <div className="quick-send" role="group" aria-labelledby="quick-send-title">
      <h2 id="quick-send-title" className="quick-send__title">
        かんたん送金
      </h2>

      <div className="quick-send__body">
        <div>
          <AmountSelect amounts={QUICK_AMOUNTS} value={amountText} onChange={changeAmount} />
        </div>
        <div>
          <PartnerSelect partners={partners} failed={partnersError} value={partnerCode} onChange={changePartner} />
        </div>
      </div>

      <button type="button" className="button send-button" onClick={handleSend} disabled={!partner || checkingBalance}>
        送金する
      </button>

      {error && (
        <p className="error quick-send__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
