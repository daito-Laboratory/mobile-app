import { useId, useState } from 'react'

export default function HelpButton({ label, children }) {
  const [open, setOpen] = useState(false)
  const id = useId()

  return (
    <>
      <button type="button" className="button button-outline help-button" aria-label={label}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        ？
      </button>
      <p id={id} className="muted help-description" hidden={!open}>{children}</p>
    </>
  )
}
