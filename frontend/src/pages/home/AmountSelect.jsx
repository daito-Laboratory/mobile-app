import { formatYen } from '../../utils/format.js'

// かんたん送金の金額選択（残高が足りるかは「送金する」を押したときに確かめる）
export default function AmountSelect({ amounts, value, onChange }) {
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
          <option key={a} value={a}>
            {formatYen(a)}
          </option>
        ))}
      </select>
    </>
  )
}
