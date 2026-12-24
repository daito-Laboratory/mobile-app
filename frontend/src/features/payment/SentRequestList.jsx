import { useEffect, useState } from 'react'
import { SkeletonList } from '../../components/Loading.jsx'
import { fetchSent } from './paymentApi.js'
import PaymentRequestRow from './PaymentRequestRow.jsx'
import '../transfer/transfer.css'
import './payment.css'

// 送った請求の一覧（IDで請求したもの、割り勘で送ったもの、請求リンク。新しい順）。
// 行は送金画面の「請求一覧」と同じ部品（PaymentRequestRow）
export default function SentRequestList() {
  const [items, setItems] = useState(null) // 届く前は null
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    fetchSent()
      .then((data) => { if (!ignore) setItems(data) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  if (error) return <p role="alert" className="error">送った請求を取得できません。{error}</p>
  if (!items) return <SkeletonList />
  if (items.length === 0) return <p className="muted">送った請求はありません</p>

  return (
    <ul className="person-list sent-requests">
      {items.map((item) => item.type === 'LINK' ? (
        // 請求リンクは相手が決まっておらず何人でも払えるので、払った人数と名前を出す
        <PaymentRequestRow
          key={`LINK-${item.id}`}
          person={null}
          amount={item.amount}
          status={{ text: `${item.payers.length}人が支払い`, done: item.payers.length > 0 }}
          createdAt={item.createdAt}
          notes={[item.payers.length > 0 ? item.payers.map((p) => p.displayName).join('・') : 'まだだれも払っていません']}
        />
      ) : (
        <PaymentRequestRow
          key={`REQUEST-${item.id}`}
          person={item.payer}
          amount={item.amount}
          status={{ text: item.paid ? '支払い済み' : '未払い', done: item.paid }}
          createdAt={item.createdAt}
          split={item.split}
        />
      ))}
    </ul>
  )
}
