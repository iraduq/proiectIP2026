import axios from "axios"

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
})

/** Pagini publice: pe ele un 401 este normal (utilizator neautentificat). */
const PUBLIC_PATHS = ["/", "/welcome", "/login", "/register"]
/** Endpoint-uri la care 401 înseamnă credențiale greșite / nicio sesiune, tratate de apelant. */
const AUTH_ENDPOINTS = ["/auth/login", "/auth/register", "/auth/me", "/auth/logout"]

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url: string = error?.config?.url ?? ""
    const isAuthCall = AUTH_ENDPOINTS.some((p) => url.endsWith(p))
    if (status === 401 && !isAuthCall && !PUBLIC_PATHS.includes(window.location.pathname)) {
      // Sesiunea a expirat: revenim la autentificare în loc să lăsăm pagina într-o stare goală.
      window.location.assign("/login")
    }
    return Promise.reject(error)
  }
)
