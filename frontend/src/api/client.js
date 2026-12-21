// バックエンドAPIを呼び出す共通関数
// 開発中は vite.config.js の proxy により /api → http://localhost:8080 に転送される

// 【仮】ログイン機能ができるまで、ログイン中ユーザーの ID（users.id）を X-User-Id ヘッダーで送る。
// 別ユーザーで試すときはブラウザのコンソールで localStorage.setItem('userId', '2') など。
// ログイン機能ができたら、ここをセッション/トークンの送信に置き換える。
function currentUserId() {
  return localStorage.getItem('userId') ?? '1'
}

async function request(method, path, body) {
  const headers = { 'X-User-Id': currentUserId() }
  if (body) headers['Content-Type'] = 'application/json'

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = res.headers.get('content-type')?.includes('application/json')
    ? await res.json()
    : null

  if (!res.ok) {
    throw new Error(data?.message ?? `APIエラー (${res.status})`)
  }
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
}
