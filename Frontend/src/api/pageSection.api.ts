import axios from 'axios';

const BASE = 'http://localhost:4000/api';
const PublicAPI = axios.create({ baseURL: BASE });
const AuthAPI = axios.create({ baseURL: BASE });

AuthAPI.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getSections = () => PublicAPI.get('/vision-mission');
export const saveSection = (key: string, content: object) =>
  AuthAPI.put(`/vision-mission/${key}`, { content });
export const deleteSection = (key: string) =>
  AuthAPI.delete(`/vision-mission/${key}`);