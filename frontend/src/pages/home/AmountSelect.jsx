import { useState } from 'react'
import { formatYen } from '../../utils/format.js'

export default function AmountSelect({ amounts, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  function close() {
    setOpen(false)
    setActive(-1)
  }

  function choose(amount) {
    onChange(String(amount))
    close()
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      const start = active < 0 && step < 0 ? 0 : active
      setActive((start + step + amounts.length) % amounts.length)
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault()
      choose(amounts[active])
    } else if (event.key === 'Escape') {
      close()
    }
  }

  return (
    <div className="quick-amount">
      <label htmlFor="quick-amount" className="field-label">金額（円）</label>
      <input
        id="quick-amount"
        className="amount-select"
        role="combobox"
        inputMode="numeric"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={open ? 'quick-amount-list' : undefined}
        aria-activedescendant={active >= 0 ? `amount-${active}` : undefined}
        value={value}
        onFocus={(event) => event.target.select()}
        onClick={() => open ? close() : setOpen(true)}
        onBlur={close}
        onKeyDown={handleKey}
        onChange={(event) => {
          onChange(event.target.value)
          close()
        }}
      />
      {open && (
        <ul className="partner-picker__list" id="quick-amount-list" role="listbox" aria-label="金額の候補">
          {amounts.map((amount, index) => (
            <li
              key={amount}
              ref={active === index ? (element) => { element?.scrollIntoView({ block: 'nearest' }) } : null}
              id={`amount-${index}`}
              role="option"
              aria-selected={active === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(amount)}
            >
              {formatYen(amount)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
