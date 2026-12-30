"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// The booking payload comes from the API enriched with package details; only
// the fields this page renders are declared (everything else is ignored).
type BookingData = {
  _id?: string;
  id?: string;
  packageName?: string;
  package?: { name?: string };
  eventType?: string;
  event?: string;
  totalPrice?: number;
  amount?: number;
  status?: string;
  paymentStatus?: string;
  eventDate?: string;
  date?: string;
  guests?: number;
  location?: string;
  pricePerGuest?: number;
  notes?: string;
};

export default function BookingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id || "");

  const [booking, setBooking] = useState<BookingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState("customer");
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    async function loadBooking() {
      const token = localStorage.getItem("caterpro_token");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const storedUser = localStorage.getItem("caterpro_user");
        if (storedUser) {
          try { setRole(JSON.parse(storedUser).role || "customer"); } catch { /* ignore */ }
        }

        // One booking, fetched by id - the server enforces ownership
        // (customers only their own, managers only their packages' bookings)
        const response = await fetch(`${API}/api/bookings/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          localStorage.removeItem("caterpro_token");
          localStorage.removeItem("caterpro_user");
          router.push("/login");
          return;
        }

        if (response.status === 404) {
          throw new Error("Booking not found or access denied.");
        }
        if (!response.ok) {
          throw new Error(data.message || "Could not load this booking.");
        }

        setBooking(data.data || data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    if (id) loadBooking();
  }, [id, router]);

  const dashboardHref =
    role === "admin" ? "/admin" : role === "manager" ? "/manager" : "/customer";

  async function handleCancel() {
    if (!booking || cancelling) return;
    if (!window.confirm("Cancel this booking? This cannot be undone.")) return;
    setCancelling(true);
    try {
      const token = localStorage.getItem("caterpro_token");
      const response = await fetch(`${API}/api/bookings/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not cancel this booking.");
      setBooking(data.data || { ...booking, status: "Cancelled" });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Could not cancel this booking.");
    } finally {
      setCancelling(false);
    }
  }

  async function handlePayNow() {
    if (!booking || paying) return;

    setPaying(true);
    setPaymentError("");

    try {
      const token = localStorage.getItem("caterpro_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API}/api/payments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ bookingId: booking._id || booking.id || id })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || data.error || "Could not start payment.");
      }

      const gatewayUrl = data.data?.gatewayUrl || data.gatewayUrl;

      if (!gatewayUrl) {
        throw new Error("Payment gateway did not return a redirect URL.");
      }

      window.location.href = gatewayUrl;
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Payment could not be started.");
      setPaying(false);
    }
  }
  const money = (value: number | string | null | undefined) =>
    `৳${Number(value || 0).toLocaleString("en-BD")}`;

  const dateText = (value: string | number | Date | null | undefined) => {
    if (!value) return "Not provided";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString("en-BD", {
          day: "numeric", month: "long", year: "numeric"
        });
  };

  if (loading) {
    return <main style={{ padding: 60, textAlign: "center" }}>Loading booking details...</main>;
  }

  if (error || !booking) {
    return (
      <main style={{ maxWidth: 750, margin: "70px auto", padding: 24 }}>
        <h1>Booking Details</h1>
        <p style={{ color: "#a33", margin: "20px 0" }}>{error || "Booking not found."}</p>
        <button onClick={() => router.push(dashboardHref)}>Back to Dashboard</button>
      </main>
    );
  }

  const packageName = booking.packageName || booking.package?.name || booking.eventType || "Catering Package";
  const total = booking.totalPrice || booking.amount || 0;
  const status = booking.status || "Pending";
  const paymentStatus = booking.paymentStatus || "Unpaid";

  const details: Array<[string, string | number]> = [
    ["Booking ID", booking._id || booking.id || id],
    ["Event Type", booking.eventType || booking.event || packageName],
    ["Package", packageName],
    ["Event Date", dateText(booking.eventDate || booking.date)],
    ["Guest Count", booking.guests || 0],
    ["Event Location", booking.location || "Not provided"],
    ["Price Per Guest", money(booking.pricePerGuest)],
    ["Total Amount", money(total)],
    ["Booking Status", status],
    ["Payment Status", paymentStatus],
    ["Additional Notes", booking.notes || "No additional notes"]
  ];

  return (
    <main style={{ minHeight: "100vh", background: "#f8f6f1", padding: "45px 20px", color: "#25352d" }}>
      <div style={{ maxWidth: 900, margin: "auto" }}>
        <button onClick={() => router.push(dashboardHref)} style={{ border: 0, background: "transparent", color: "#78502c", cursor: "pointer", fontWeight: 700, marginBottom: 24 }}>
          ← Back to Dashboard
        </button>

        <section style={{ background: "#fff", borderRadius: 18, padding: 32, boxShadow: "0 8px 30px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, borderBottom: "1px solid #eee", paddingBottom: 22, marginBottom: 25 }}>
            <div>
              <p style={{ color: "#a17a43", fontSize: 12, fontWeight: 800, letterSpacing: 2 }}>CATERPRO · RESERVATION</p>
              <h1 style={{ fontSize: 30, margin: "8px 0" }}>Booking / Quotation Details</h1>
              <p style={{ color: "#777", fontSize: 13 }}>Your complete catering reservation summary</p>
            </div>
            <span style={{ background: "#f4ead8", color: "#79552d", padding: "10px 18px", borderRadius: 30, fontWeight: 700 }}>{status}</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 18 }}>
            {details.map(([label, value]) => (
              <div key={label} style={{ background: "#faf9f6", border: "1px solid #eee9df", borderRadius: 12, padding: 18 }}>
                <p style={{ color: "#8b806e", fontSize: 11, fontWeight: 800, letterSpacing: 1, marginBottom: 9 }}>{label.toUpperCase()}</p>
                <strong style={{ fontSize: 15, overflowWrap: "anywhere" }}>{String(value)}</strong>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 28, padding: 22, background: "#f5eee2", borderRadius: 12 }}>
            <p style={{ color: "#79552d", fontWeight: 700 }}>Quotation Summary</p>
            <h2 style={{ fontSize: 32, marginTop: 8 }}>{money(total)}</h2>
            <p style={{ color: "#71685c", fontSize: 13, marginTop: 6 }}>Final booking amount recorded by CaterPro.</p>
          </div>

          {paymentError && (
            <p role="alert" style={{ color: "#a33", marginTop: 18 }}>{paymentError}</p>
          )}

          <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button onClick={() => router.push(dashboardHref)} style={{ background: "#6b2737", color: "#fff", padding: "13px 22px", border: 0, borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>My Bookings</button>
            <button onClick={() => window.print()} style={{ background: "#244b38", color: "#fff", padding: "13px 22px", border: 0, borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>Print Quotation</button>            {role === "customer" && status.toLowerCase() === "completed" && (
              paymentStatus.toLowerCase() === "paid" ? (
                <span style={{ background: "#e4f3e9", color: "#245c38", padding: "13px 22px", borderRadius: 8, fontWeight: 700 }}>
                  Payment Complete ✓
                </span>
              ) : (
                <button
                  onClick={handlePayNow}
                  disabled={paying}
                  style={{ background: "#a17a43", color: "#fff", padding: "13px 22px", border: 0, borderRadius: 8, cursor: paying ? "wait" : "pointer", fontWeight: 700, opacity: paying ? 0.7 : 1 }}
                >
                  {paying ? "Connecting to SSLCommerz..." : `Pay ${money(total)} securely →`}
                </button>
              )
            )}
            {role === "customer" && ["Pending", "Confirmed"].includes(status) && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                style={{ background: "#a33", color: "#fff", padding: "13px 22px", border: 0, borderRadius: 8, cursor: cancelling ? "wait" : "pointer", fontWeight: 700, opacity: cancelling ? 0.7 : 1 }}
              >
                {cancelling ? "Cancelling..." : "Cancel Booking"}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
