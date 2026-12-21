import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { AUTH_EXPIRED_EVENT } from '../api/client.js'
import { fetchMe } from '../api/authApi.js'

// ログインしている人だけが入れる画面を囲む。
// ログインしていなければログイン画面へ戻す。使っている途中でログインが切れたときも同じ。
export default function RequireAuth() {
  const [status, setStatus] = useState('checking') // checking | in | out

  useEffect(() => {
    fetchMe()
      .then(() => setStatus('in'))
      .catch(() => setStatus('out'))
  }, [])

  useEffect(() => {
    const onExpired = () => setStatus('out')
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  if (status === 'checking') return <p className="page muted">読み込み中…</p>
  if (status === 'out') return <Navigate to="/login" replace />
  return <Outlet />
}
