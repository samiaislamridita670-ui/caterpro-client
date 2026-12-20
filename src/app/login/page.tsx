"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function LoginPage() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const form = new FormData(e.currentTarget);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password")
        })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Login failed");

      localStorage.setItem("caterpro_token", data.token);
      localStorage.setItem("caterpro_user", JSON.stringify(data.user));

      window.location.href =
        data.user.role === "admin" ? "/admin" :
        data.user.role === "manager" ? "/manager" : "/customer";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="container">
        <div className="form-card">
          <Link href="/" className="logo">◉ Cater<span>Pro</span></Link>
          <h1>Welcome Back!</h1>
          <p>Login to your CaterPro account.</p>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input className="field" name="email" type="email" required placeholder="Enter your email" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="field" name="password" type="password" required placeholder="Enter your password" />
            </div>
            {message && <div className="form-message">{message}</div>}
            <button className="btn btn-primary form-submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
          <p style={{ textAlign: "center", marginTop: 25 }}>
            Don't have an account? <Link href="/register" style={{ color: "var(--burgundy)", fontWeight: 700 }}>Create Account</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
