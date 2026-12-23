// バックエンドAPIを呼び出す共通関数
// 開発中は vite.config.js の proxy により /api → http://localhost:8080 に転送される
//
// ログイン状態は Cookie（セッション）に持つ。同じ場所（localhost:5173）への通信なので、ブラウザが自動で送る。

// ログインが切れた（401）ときに送るイベント。components/RequireAuth.jsx がログイン画面に戻す。
export const AUTH_EXPIRED_EVENT = 'auth:expired'

async function request(method, path, body) {
  // 写真などのファイルは FormData で送る（Content-Type はブラウザが付ける）。それ以外は JSON
  const isForm = body instanceof FormData
  const res = await fetch(`/api${path}`, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  })

  const data = res.headers.get('content-type')?.includes('application/json')
    ? await res.json()
    : null

  if (!res.ok) {
    // ログイン・新規登録のエラー（IDやパスワードの間違い）は、その画面に出すので戻さない
    if (res.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    const error = new Error(data?.message ?? `APIエラー (${res.status})`)
    error.status = res.status
    throw error
  }
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
}
