// 仕様: docs/contacts.md
import { useEffect, useState } from 'react'
import { fetchContacts } from './contactsApi.js'

/**
 * 選べる相手の一覧。取れなくてもIDの入力で先に進めるので、エラーは出さずに空のままにする。
 * reloadKey：変わったら取り直す（グループのメンバーを変えたあとなど）
 */
export function useContacts(reloadKey) {
  const [contacts, setContacts] = useState([])

  useEffect(() => {
    let ignore = false
    fetchContacts()
      .then((data) => { if (!ignore) setContacts(data) })
      .catch(() => {})
    return () => { ignore = true }
  }, [reloadKey])

  return contacts
}
