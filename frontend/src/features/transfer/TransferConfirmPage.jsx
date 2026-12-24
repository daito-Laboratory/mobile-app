// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { fetchBalance } from '../balance/balanceApi.js'
import { payRequest } from '../payment/paymentApi.js'
import { sendTransfer } from './transferApi.js'
import { formatYen } from '../../utils/format.js'
import './transfer.css'

import MemoField from './MemoField.jsx'

// 画面遷移で渡されたデータを { recipient: { userCode, displayName }, amount, paymentRequestId? } の形にそろえる。
// 次の2か所から来る：
//   - 送金画面（TransferPage）          … { recipient: { userCode, displayName }, amount }
//                                         届いた請求を選んだときは paymentRequestId（請求の id）も付く
//   - ホームのかんたん送金（HomePage）  … { receiverUserCode, receiverDisplayName, amount }
function toTransferInput(state) {
  if (state?.recipient) return state
  if (state?.receiverUserCode) {
    return {
      recipient: {
        userCode: state.receiverUserCode,
        displayName: state.receiverDisplayName ?? state.receiverUserCode,
      },
      amount: state.amount,
    }
  }
  return null
}

// 送金確認画面（内容を確認して送金する）
export default function TransferConfirmPage() {
  const navigate = useNavigate()
  const input = toTransferInput(useLocation().state)

  // 二重送金防止：この画面を開くたびに1つだけ作る ID。
  // ボタン連打や通信の再送で同じ ID が2回届いても、サーバーは1回しか送金しない
  const [requestId] = useState(() => crypto.randomUUID())
  const [sending, setSending] = useState(false)
  const [memo, setMemo] = useState(input?.memo ?? '')
  const [error, setError] = useState('')

  // URL を直接開いたときなど、入力がなければ送金画面へ
  if (!input?.recipient || !input?.amount) {
    return <Navigate to="/transfer" replace />
  }
  const { recipient, amount, paymentRequestId } = input
  const isRequest = paymentRequestId !== undefined // 届いた請求に払う（金額は請求で決まっている）

  async function handleSend() {
    if (sending) return
    setSending(true) // 送信中はボタンを無効化
    setError('')
    try {
      let result
      if (isRequest) {
        // 届いた請求に払う。請求の API で払うと、請求も「支払い済み」になる（docs/payment-request.md）
        await payRequest(paymentRequestId, memo.trim() || undefined)
        const { balance } = await fetchBalance()
        result = { receiver: recipient, amount, balance, createdAt: new Date().toISOString() }
      } else {
        result = await sendTransfer({ receiverUserCode: recipient.userCode, amount, requestId, memo: memo.trim() || undefined })
      }
      // replace: ブラウザの「戻る」でこの画面に戻って再送できないようにする
      navigate('/transfer/complete', { replace: true, state: result })
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }

  return (
    <section className="page">
      <h1>送金確認</h1>
      <p className="muted">以下の内容で送金します。よろしければ「送金する」を押してください。</p>

      <dl className="summary">
        <div>
          <dt>送金先</dt>
          <dd className="summary-person"><Avatar name={recipient.displayName} userCode={recipient.userCode} />{recipient.displayName}</dd>
        </div>
        <div>
          <dt>金額</dt>
          <dd className="summary-amount">{formatYen(amount)}</dd>
        </div>
        {isRequest && (
          <div>
            <dt>内容</dt>
            <dd>届いた請求</dd>
          </div>
        )}
      </dl>

      {isRequest && input.requestMemo && <p className="request-memo">請求メモ：{input.requestMemo}</p>}
      <MemoField value={memo} onChange={setMemo} disabled={sending} />

      {error && <p className="error">{error}</p>}

      <button className="button" type="button" onClick={handleSend} disabled={sending}>
        {sending ? '送金中…' : '送金する'}
      </button>
      <button
        className="button button-light button-outline"
        type="button"
        disabled={sending}
        onClick={() => navigate('/transfer', { state: isRequest ? { paymentRequestId, memo } : { ...input, memo } })}
      >
        {isRequest ? '戻る' : '戻って修正する'}
      </button>
    </section>
  )
}
