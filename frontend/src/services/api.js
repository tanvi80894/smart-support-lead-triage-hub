import axios from 'axios'

const client = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || '').replace(/\/$/, ''),
  timeout: 45000, // AI triage can take a few seconds; Render free tier may be waking up
})

// Turn any failure into a friendly { message, fields } error
client.interceptors.response.use(
  (r) => r,
  (err) => {
    const e = err.response?.data?.error
    const message = e?.message || (err.code === 'ECONNABORTED' ? 'The server took too long to respond.' : 'Cannot reach the server. Is the backend running?')
    return Promise.reject({ message, fields: e?.fields || {}, status: err.response?.status })
  },
)

export const createInquiry = (payload) => client.post('/api/inquiries', payload).then((r) => r.data)
export const getInquiries = (params) => client.get('/api/inquiries', { params }).then((r) => r.data)
export const getInquiry = (id) => client.get(`/api/inquiries/${id}`).then((r) => r.data.data)
export const updateStatus = (id, status) => client.patch(`/api/inquiries/${id}/status`, { status }).then((r) => r.data.data)
export const retryAi = (id) => client.post(`/api/inquiries/${id}/retry-ai`).then((r) => r.data.data)
export const deleteInquiry = (id) => client.delete(`/api/inquiries/${id}`).then((r) => r.data.data)
export const getStats = () => client.get('/api/dashboard/stats').then((r) => r.data.data)
export const getHealth = () => client.get('/api/health').then((r) => r.data.data)
export const retryAll = () => client.post('/api/inquiries/retry-all').then((r) => r.data.data)
