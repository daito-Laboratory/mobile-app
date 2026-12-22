import { formatYen } from '../../utils/format.js'

// かんたん送金の金額選択。残高を超える金額は選べない（balance が null の間は全部選べる）
export default function AmountSelect({ amounts, value, onChange, balance }) {
  return (
    <>
      <label htmlFor="quick-amount" className="field-label">
        金額
      </label>
      <select
        id="quick-amount"
        className="amount-select"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {amounts.map((a) => (
          <option key={a} value={a} disabled={balance !== null && a > balance}>
            {formatYen(a)}
          </option>
        ))}
      </select>
    </>
  )
}
