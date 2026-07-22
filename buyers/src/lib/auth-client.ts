import { createAuthClient } from "better-auth/react"
import { passkeyClient } from "@better-auth/passkey/client"

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export const authClient = createAuthClient({
    baseURL: API_URL.replace('/api', ''),
    plugins: [
        passkeyClient()
    ]
})
