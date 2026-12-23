// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { SkeletonList } from '../../components/Loading.jsx'
import PersonButton from './PersonButton.jsx'
import './transfer.css'

// 相手を選ぶ（上：ユーザーIDか電話番号で検索、下：取引した相手。枠の中でスクロール）。送金と、IDでの請求で使う
// picker は usePersonPicker の戻り値。置く画面の <section> には transfer-select クラスを付ける（画面の高さに収める）
export default function PersonPicker({ picker, onChoose }) {
  const { query, setQuery, partners, partnersError, search, searching, searched } = picker
  return (
    <>
      <div className="transfer-select__search">
        <label className="transfer-field">
          ユーザーIDまたは電話番号で探す
          <input
            type="search"
            autoCapitalize="none"
            autoComplete="off"
            placeholder="例：bob / 09012345678"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {(searching || searched) && (
          <div className="person-list search-results" role="region" aria-label="検索の結果" aria-live="polite">
            {searching ? (
              <p className="muted">検索中…</p>
            ) : search.error ? (
              <p className="error">{search.error}</p>
            ) : search.results.length === 0 ? (
              <p className="muted">見つかりません</p>
            ) : (
              search.results.map((person) => (
                <PersonButton key={person.userCode} person={person} onClick={() => onChoose(person)} />
              ))
            )}
          </div>
        )}
      </div>

      <section className="transfer-select__partners" aria-labelledby="partners-heading">
        <h2 id="partners-heading" className="transfer-select__heading">取引した相手</h2>
        <div className="person-list partner-box">
          {partnersError ? (
            <p className="error">取引した相手を取得できません。{partnersError}</p>
          ) : partners === null ? (
            <SkeletonList />
          ) : partners.length === 0 ? (
            <p className="muted">まだ取引した相手がいません</p>
          ) : (
            partners.map((person) => (
              <PersonButton key={person.userCode} person={person} onClick={() => onChoose(person)} />
            ))
          )}
        </div>
      </section>
    </>
  )
}
