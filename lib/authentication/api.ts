import axios from "axios";
import { getToken, logout } from "./session";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(
  /\/+$/,
  "",
);

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  if (!API_URL) {
    throw new Error(
      "Configure NEXT_PUBLIC_API_URL no ficheiro .env.local do frontend.",
    );
  }

  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.startsWith("/auth/")
    ) {
      const currentToken = getToken();

      if (
        !currentToken ||
        error.config?.headers?.Authorization === `Bearer ${currentToken}`
      ) {
        logout();
      }
    }

    return Promise.reject(error);
  },
);