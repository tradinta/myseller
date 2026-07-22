import { createAuthClient } from "better-auth/react"
import { organizationClient } from "better-auth/client/plugins"

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_AUTH_URL || process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || "http://localhost:3001", // Point directly to the API backend
    plugins: [
        organizationClient()
    ]
})
