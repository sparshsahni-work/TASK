import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 15_000 });

export async function getDashboard() {
  return (await api.get('/dashboard/summary')).data;
}
export async function getConversations() {
  return (await api.get('/conversations?limit=50')).data;
}
export async function getIncidents() {
  return (await api.get('/incidents?limit=100')).data;
}
export async function getPolicies() {
  return (await api.get('/policies')).data;
}
export async function analyzeCall(payload) {
  return (await api.post('/conversations/analyze', payload)).data;
}
export async function updateIncident(id, status) {
  return (await api.patch(`/incidents/${id}/status`, { status })).data;
}
export async function getConversation(id) {
  return (await api.get(`/conversations/${id}`)).data;
}
