import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import BalanceCard from '../features/balance/BalanceCard.jsx'

// ホーム（残高）画面
export default function HomePage() {
  const [health, setHealth] = useState('確認中…')

  // バックエンドとDBにつながっているかの確認（ひな形用。実装時に置き換えてOK）
  useEffect(() => {
    api
      .get('/health')
      .then((data) => setHealth(`OK（DB: ${data.database}）`))
      .catch(() => setHealth('バックエンドに接続できません'))
  }, [])

  return (
    <section className="page">
      <h1>ホーム</h1>
      <BalanceCard />
      <p className="health">API: {health}</p>
    </section>
  )
}
