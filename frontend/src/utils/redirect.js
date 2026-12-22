// ログイン・新規登録のあとに戻る画面（請求リンクから来た人を、請求の画面に戻すため）。
// RequireAuth が location.state.from に入れ、ログイン画面と新規登録画面が読む。

/** 戻り先にしてよい画面か。アプリの中の画面（/ で始まる。// で始まるほかのサイトは不可）だけ認める。 */
export function nextPath(state) {
  const from = state?.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : null
}
