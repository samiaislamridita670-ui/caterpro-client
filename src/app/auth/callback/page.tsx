"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function AuthCallbackPage() {
  const [message, setMessage] = useState("Verifying Google account...");

  useEffect(() => {
    let active = true;

    async function completeLogin() {
      try {
        const result = await authClient.getSession({
          fetchOptions: {
            onSuccess: (ctx) => {
              const token = ctx.response.headers.get("set-auth-token");

              if (token) {
                localStorage.setItem("caterpro_token", token);
              }
            }
          }
        });

        if (result.error || !result.data?.user) {
          throw new Error("Could not verify Google session.");
        }

        const token = localStorage.getItem("caterpro_token");

        if (!token) {
          throw new Error("Authentication token was not received.");
        }

        const response = await fetch(
          "https://caterpro-server-amk3.onrender.com/api/auth/me",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.user) {
          throw new Error("Could not load CaterPro account.");
        }

        localStorage.setItem("caterpro_user", JSON.stringify(data.user));

        if (!active) return;

        window.location.replace(
          data.user.role === "admin" ? "/admin" :
          data.user.role === "manager" ? "/manager" :
          "/customer"
        );
      } catch (error) {
        if (!active) return;

        setMessage(
          error instanceof Error ? error.message : "Google login failed."
        );

        localStorage.removeItem("caterpro_token");
        localStorage.removeItem("caterpro_user");
      }
    }

    completeLogin();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main style={{
      minHeight: "70vh",
      display: "grid",
      placeItems: "center",
      textAlign: "center",
      padding: 30
    }}>
      <div>
        <h2>CaterPro Authentication</h2>
        <p>{message}</p>
      </div>
    </main>
  );
}
