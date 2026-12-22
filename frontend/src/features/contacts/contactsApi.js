// 仕様: docs/contacts.md
import { api } from '../../api/client.js'

// 取引したことのある相手と、同じグループの人 → [{ userCode, displayName }]（よく取引する順）
export const fetchContacts = () => api.get('/contacts')
