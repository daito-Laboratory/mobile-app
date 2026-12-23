// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import './budget.css'

/**
 * 長い説明を開け閉めする「？」ボタン。説明そのものは、呼ぶ側が id を controls に合わせて置く。
 *
 * @param {{ label: string, controls: string, open: boolean, onToggle: () => void }} props
 */
export default function HelpButton({ label, controls, open, onToggle }) {
  return (
    <button
      type="button"
      className="budget-help"
      aria-label={label}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
    >
      <span className="budget-help__icon" aria-hidden="true">
        ？
      </span>
    </button>
  )
}
