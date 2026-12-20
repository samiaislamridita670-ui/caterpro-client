import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL:
    process.env.NEXT_PUBLIC_AUTH_CLIENT_URL ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000")
});