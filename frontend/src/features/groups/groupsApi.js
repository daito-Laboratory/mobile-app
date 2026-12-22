import { api } from '../../api/client.js'

export const fetchGroups = () => api.get('/groups')
export const createGroup = (name, userCodes) => api.post('/groups', { name, userCodes })
export const inviteMember = (id, userCode) => api.post(`/groups/${id}/members`, { userCode })
export const changePermission = (id, userCode, canInvite) =>
  api.put(`/groups/${id}/permission`, { userCode, canInvite })
export const leaveGroup = (id) => api.delete(`/groups/${id}/membership`)
