import axios from 'axios';

const baseURL =
  process.env.REACT_APP_API_URL?.replace(/\/$/, '') || 'http://localhost:3010';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});
