import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

export async function validateUrl(url) {
  const res = await axios.post(`${API_BASE}/validate_url`, { url })
  return res.data
}

export async function generateQuiz(url) {
  const res = await axios.post(`${API_BASE}/generate_quiz`, { url })
  return res.data
}

export async function fetchHistory() {
  const res = await axios.get(`${API_BASE}/history`)
  return res.data
}

export async function fetchQuizById(id) {
  const res = await axios.get(`${API_BASE}/quiz/${id}`)
  return res.data
}


