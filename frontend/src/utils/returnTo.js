import { matchPath } from 'react-router-dom'

// 請求リンクを開いた人がログイン・新規登録・チャージしたあと、その請求に戻るための決まり。
// RequireAuth と請求の画面が location.state.returnTo に入れ、ログイン・新規登録・チャージの画面が使う。
// ほかの画面から来たときは、今までどおりホームに進む。

export const isPaymentLink = (pathname) => matchPath('/pay/:token', pathname) !== null

export const returnPath = (state) => state?.returnTo ?? '/'
