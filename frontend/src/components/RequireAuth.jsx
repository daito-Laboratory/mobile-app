import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AUTH_EXPIRED_EVENT } from '../api/client.js'
import { fetchMe } from '../api/authApi.js'
import { Spinner } from './Loading.jsx'

// ログインしている人だけが入れる画面を囲む。
// ログインしていなければログイン画面へ戻す。使っている途中でログインが切れたときも同じ。
// 請求リンク（/pay/<番号>）を開いた人は、アカウントを持っていないことが多いので新規登録画面へ送り、
// 登録・ログインのあとに請求の画面へ戻す（戻り先は state.from。utils/redirect.js）。
export default function RequireAuth() {
  const [status, setStatus] = useState('checking') // checking | in | out
  const location = useLocation()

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

  // ログイン画面に移る人にホームの枠が見えないよう、分かるまでは「くるくる」だけを出す
  if (status === 'checking') return <Spinner fullScreen />
  if (status === 'out') {
    if (location.pathname.startsWith('/pay/')) {
      return <Navigate to="/signup" replace state={{ from: location.pathname }} />
    }
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}
