import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDemoSms } from '../api/authApi.js'
import HelpMark from '../components/HelpMark.jsx'
import { Spinner } from '../components/Loading.jsx'
import PageHeader from '../components/PageHeader.jsx'
import './UserSettings.css'

// お試し SMS：本物の SMS の代わりに、このブラウザに届いたメッセージを見る（仕様: docs/user-settings.md の「パスワードの再設定」）
// ログインしていなくても開ける。リンクを押すと、アプリの中の画面（パスワードの再設定）に進む
export default function DemoSmsPage() {
  const [messages, setMessages] = useState(null) // null は読み込み中
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDemoSms()
      .then(setMessages)
      .catch((e) => setError(e.message))
  }, [])

  return (
    <section className="page">
      <PageHeader title="お試し SMS" backTo="/login" backLabel="ログインに戻る">
        <HelpMark topic="お試し SMS">
          <p>このアプリは本物の SMS を送りません。電話番号に届くはずの SMS を、ここで見られます。</p>
          <p>見られるのは、この端末で送るように頼んだ SMS だけです。</p>
        </HelpMark>
      </PageHeader>

      {error && (
        <p className="user-error" role="alert">
          {error}
        </p>
      )}
      {messages === null && !error && <Spinner />}
      {messages?.length === 0 && <p className="demo-sms-empty">SMS はまだ届いていません</p>}
      {messages?.length > 0 && (
        <ul className="demo-sms-list" aria-label="届いた SMS">
          {messages.map((sms) => (
            <li key={sms.sentAt + sms.text} className="demo-sms">
              <p className="demo-sms-meta">
                <span>{sms.to} 宛て</span>
                <time dateTime={sms.sentAt}>
                  {new Date(sms.sentAt).toLocaleString('ja-JP', { dateStyle: 'short', timeStyle: 'short' })}
                </time>
              </p>
              <p className="demo-sms-text">
                {/* リンクの行は、長くても枠の中で折り返すよう分けて出す */}
                {sms.text.split('\n').map((line, i) => (
                  <span key={i} className={/^https?:\/\//.test(line) ? 'demo-sms-url' : undefined}>
                    {line}
                  </span>
                ))}
              </p>
              {sms.link && (
                <Link className="button button-outline" to={sms.link}>
                  リンクを開く
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
