import { api } from '../../api/client.js'

const path = '/payment-requests'

export const fetchPending = () => api.get(path)
export const createRequest = (body) => api.post(path, body)
export const payRequest = (id) => api.post(`${path}/${id}/pay`)
