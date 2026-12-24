import Avatar from './Avatar.jsx'

// 相手1人分の表示（アイコン・表示名・ユーザーID）。相手を選ぶ画面で使う
// ユーザーIDを出すのは、同じ表示名の人を見分けるため
export default function UserLabel({ user }) {
  return (
    <span className="user-label">
      <Avatar name={user.displayName} userCode={user.userCode} />
      <span className="user-label__text">
        <span className="user-label__name">{user.displayName}</span>
        <span className="user-label__code">@{user.userCode}</span>
      </span>
    </span>
  )
}
