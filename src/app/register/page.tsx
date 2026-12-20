"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function RegisterPage() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    const confirmPassword = String(form.get("confirmPassword"));

    if (password !== confirmPassword) {
      setMessage("Passwords do not match!");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed");

      localStorage.setItem("caterpro_token", data.token);
      localStorage.setItem("caterpro_user", JSON.stringify(data.user));
      window.location.href = "/customer";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Registration failed");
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
          <h1>Create Account</h1>
          <p>Join CaterPro and make your events special.</p>
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label>Full Name</label><input className="field" name="name" required placeholder="Enter your full name" /></div>
            <div className="form-group"><label>Email Address</label><input className="field" name="email" type="email" required placeholder="Enter your email" /></div>
            <div className="form-group"><label>Password</label><input className="field" name="password" type="password" minLength={8} required placeholder="Minimum 8 characters" /></div>
            <div className="form-group"><label>Confirm Password</label><input className="field" name="confirmPassword" type="password" required placeholder="Confirm your password" /></div>
            <p style={{ fontSize: 13 }}>New registrations create Customer accounts. Manager access is controlled by the administrator.</p>
            {message && <div className="form-message">{message}</div>}
            <button className="btn btn-primary form-submit" disabled={loading}>{loading ? "Creating account..." : "Create Account"}</button>
          </form>
          <p style={{ textAlign: "center", marginTop: 25 }}>Already have an account? <Link href="/login" style={{ color: "var(--burgundy)", fontWeight: 700 }}>Login</Link></p>
        </div>
      </main>
      <Footer />
    </>
  );
}
