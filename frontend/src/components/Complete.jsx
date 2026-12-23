// 操作が終わったことを伝える表示（送金・請求リンクの支払い・チャージの完了画面で使う）
// 大きなチェックマークが動いて出て、その下に金額と文を出す。
// amount：金額（formatYen 済みの文字）、message：「Bob さんに送金しました」など、
// details：下に並べる内容 [{ label, value }]（日時、残高など。なければ省く）
export default function Complete({ amount, message, details = [] }) {
  return (
    <>
      <div className="complete" role="status">
        <svg className="complete-mark" viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
          <circle className="complete-circle" cx="40" cy="40" r="38" />
          <path className="complete-check" d="M24 41l11 11 21-23" pathLength="1" />
        </svg>
        <p className="complete-amount">{amount}</p>
        <p className="complete-message">{message}</p>
      </div>
      {details.length > 0 && (
        <dl className="summary">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}
