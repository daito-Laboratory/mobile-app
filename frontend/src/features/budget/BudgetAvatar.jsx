// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import './budget.css'

const STATUS_LABELS = { CAUTION: '注意', WARNING: '使いすぎ' }

/**
 * 使いすぎの状態で色が変わるユーザーアイコン（普段はグレー、注意は黄色、使いすぎは赤）。
 * ホームと使いすぎチェックの画面のほか、グループ画面など人のアイコンを並べるところでもそのまま使える。
 *
 * 状態は色だけでなく「!」の印と文字でも出す。横に状態の説明を別に出す画面だけ showLabel={false} にする。
 *
 * @param {Object} props
 * @param {string} props.displayName 表示名（1文字目をアイコンに出す）
 * @param {import('./budgetApi.js').BudgetStatus} [props.status] なければ普段の色
 * @param {boolean} [props.showLabel] アイコンの下に「注意」「使いすぎ」を出すか
 */
export default function BudgetAvatar({ displayName, status = 'UNSET', showLabel = true }) {
  const label = STATUS_LABELS[status]

  return (
    <span className={`budget-avatar budget-avatar--${status.toLowerCase()}`}>
      <span
        className="budget-avatar__circle"
        role="img"
        aria-label={label ? `${displayName}（${label}）` : displayName}
      >
        {/* 絵文字などが途中で切れないよう、文字単位で1文字目を取る */}
        {[...displayName][0]}
        {label && <span className="budget-avatar__mark">!</span>}
      </span>
      {showLabel && label && (
        <span className="budget-avatar__label" aria-hidden="true">
          {label}
        </span>
      )}
    </span>
  )
}
