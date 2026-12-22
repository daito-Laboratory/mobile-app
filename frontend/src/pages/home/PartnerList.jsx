// よく取引する相手の一覧。1人だけ選べる（選んでいる人をもう一度押すと解除）
// partners: [{ userCode, displayName }]、selectedCode: 選んでいる相手の users.user_code（なければ ''）
export default function PartnerList({ partners, selectedCode, onSelect }) {
  return (
    <div>
      <p className="field-label" id="partner-label">
        よく取引する相手
      </p>
      {partners.length === 0 ? (
        <p className="partner-empty">まだ取引がありません</p>
      ) : (
        <ul className="partner-list" role="radiogroup" aria-labelledby="partner-label">
          {partners.map((p) => {
            const selected = p.userCode === selectedCode
            return (
              <li key={p.userCode}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={'partner' + (selected ? ' is-selected' : '')}
                  onClick={() => onSelect(selected ? '' : p.userCode)}
                >
                  <span className="partner__avatar" aria-hidden="true">
                    {p.displayName.charAt(0)}
                  </span>
                  <span className="partner__text">
                    <span className="partner__name">{p.displayName}</span>
                    <span className="partner__code">@{p.userCode}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
