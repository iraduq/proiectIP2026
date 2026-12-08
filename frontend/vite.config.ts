import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://images.unsplash.com https://fastapi.tiangolo.com",
  "font-src 'self' data:",
  "connect-src 'self' http://localhost:8000 http://127.0.0.1:8000 http://localhost:5173 ws://localhost:5173",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ") + ";"

// CSP strict pentru build-ul de productie (vite preview): fara unsafe-inline / unsafe-eval
const prodCsp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: https://images.unsplash.com https://fastapi.tiangolo.com",
  "font-src 'self' data:",
  "connect-src 'self' http://localhost:8000 http://127.0.0.1:8000",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ") + ";"

const securityHeaders = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": csp,
}

// Respinge cereri cu path traversal / parametru de versiune invalid (fals pozitiv ZAP pe ?v=%2Freact.js)
function securityHardeningPlugin(): Plugin {
  const bad = /(\.\.|%2e%2e|%2f|%5c|\\|c:\/|\/etc\/)/i
  const reject = (req: any, res: any, next: any) => {
    const raw: string = req.url ?? ""
    const [path, query = ""] = raw.split("?")
    let invalid = bad.test(query) || /\.\.|%2e%2e/i.test(path)
    const v = new URLSearchParams(query).get("v")
    if (!invalid && v !== null && path.includes("/.vite/deps/") && !/^[a-zA-Z0-9_-]+$/.test(v)) invalid = true
    if (invalid) {
      res.statusCode = 400
      res.setHeader("Content-Type", "text/plain")
      res.end("Bad Request")
      return
    }
    next()
  }
  return {
    name: "security-hardening",
    configureServer(server) { server.middlewares.use(reject) },
    configurePreviewServer(server) { server.middlewares.use(reject) },
  }
}

export default defineConfig({
  plugins: [react(), securityHardeningPlugin()],
  server: {
    port: 5173,
    headers: securityHeaders,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 5173,
    headers: {
      ...securityHeaders,
      "Content-Security-Policy": prodCsp,
      "Cache-Control": "no-store",
    },
  },
})

