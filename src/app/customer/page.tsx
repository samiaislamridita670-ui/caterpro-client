"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyData = any;

function getArray(data: AnyData, keys: string[] = []) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function money(value: number) {
  return `৳${Number(value || 0).toLocaleString("en-BD")}`;
}

function dateText(value: string) {
  if (!value) return "Date not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

async function request(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => ({}));

  if (response.status === 401) {
    localStorage.removeItem("caterpro_token");
    localStorage.removeItem("caterpro_user");
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(result.message || result.error || "Request failed");
  }

  return result;
}

// One idempotency key per booking-form session. A double click, a browser
// retry or a resubmit after a lost response reuses the same key, so the server
// returns the booking it already created instead of a second one. The key is
// regenerated every time the form is (re)opened, so changing the details and
// submitting again still creates a genuinely new booking.
function makeRequestId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Non-secure context: fall back to a random string
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 12)}`;
}

export default function CustomerDashboard() {
  const [active, setActive] = useState("Overview");
  const [selectedBooking, setSelectedBooking] = useState<AnyData | null>(null);
  const [search, setSearch] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [user, setUser] = useState<AnyData>(null);
  const [bookings, setBookings] = useState<AnyData[]>([]);
  const [packages, setPackages] = useState<AnyData[]>([]);
  const [payments, setPayments] = useState<AnyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [bookingPackage, setBookingPackage] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [guests, setGuests] = useState(50);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Idempotency key for the booking form. Kept in a ref (not state) so a rapid
  // double click reads the same value, and rotated whenever the form is opened
  // or a booking is accepted, so a fresh form always creates a new booking.
  const requestIdRef = useRef("");
  const [payBanner, setPayBanner] = useState<{ kind: string; text: string } | null>(null);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("caterpro_token") || ""
      : "";

  const menu = [
    ["Overview", "◫"],
    ["Browse Packages", "▤"],
    ["My Bookings", "▣"],
    ["Payment History", "৳"],
    ["My Profile", "♙"],
  ];

  async function loadDashboard() {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [meResult, bookingResult, packageResult] = await Promise.all([
        request("/api/auth/me", token),
        request("/api/bookings", token),
        request("/api/packages?limit=100", token),
      ]);

      setUser(meResult.user || meResult.data?.user || meResult.data || meResult);
      setBookings(getArray(bookingResult, ["bookings", "results"]));
      setPackages(getArray(packageResult, ["packages", "results"]));

      // Payment history is isolated to this customer on the server. It loads
      // separately so a payments failure never blanks the whole dashboard.
      try {
        const paymentResult = await request("/api/payments", token);
        setPayments(getArray(paymentResult, ["payments", "transactions", "results"]));
      } catch {
        setPayments([]);
      }
    } catch (err: AnyData) {
      setError(err.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard());

    // Payment gateway redirected back: show the callback result once
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    if (payment) {
      const messages: Record<string, string> = {
        success: "Payment verified successfully. Your booking is now marked as Paid.",
        failed: "The payment did not complete. No charge was confirmed — you can try again.",
        cancelled: "The payment was cancelled. No charge was made.",
      };
      queueMicrotask(() => setPayBanner({ kind: payment, text: messages[payment] || "Payment status updated." }));
      params.delete("payment");
      params.delete("tran_id");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}`
      );
    }
  }, []);

  const filteredPackages = useMemo(
    () =>
      packages.filter((p) =>
        `${p.name || ""} ${p.category || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [packages, search]
  );

  // Fresh idempotency key for each new booking form session
  useEffect(() => {
    if (active === "New Booking") requestIdRef.current = makeRequestId();
  }, [active]);

  const completed = bookings.filter(
    (b) => String(b.status).toLowerCase() === "completed"
  ).length;

  const upcoming = bookings.filter((b) =>
    ["confirmed", "preparation", "in progress"].includes(
      String(b.status).toLowerCase()
    )
  ).length;

  const totalSpending = payments
    .filter((p) => String(p.status).toLowerCase() === "paid")
    .reduce((sum, p) => sum + Number(p.amount || p.totalAmount || 0), 0);

  const nextBooking = bookings.find((b) =>
    ["confirmed", "preparation", "in progress"].includes(
      String(b.status).toLowerCase()
    )
  );

  function logout() {
    localStorage.removeItem("caterpro_token");
    localStorage.removeItem("caterpro_user");
    window.location.href = "/login";
  }

  // Start an SSLCommerz payment for a completed, unpaid booking.
  // The server verifies everything (amount, ownership, status) and returns
  // the hosted gateway page URL; the browser is redirected there.
  async function payNow(bookingId: string) {
    setPaying(true);
    setError("");
    setSuccess("");
    try {
      const result = await request("/api/payments", token, {
        method: "POST",
        body: JSON.stringify({ bookingId }),
      });
      const gatewayUrl = result.data?.gatewayUrl || result.gatewayUrl;
      if (!gatewayUrl) {
        throw new Error("The payment gateway did not return a redirect URL.");
      }
      window.location.href = gatewayUrl;
    } catch (err: AnyData) {
      setError(err.message || "Could not start the payment.");
      setPaying(false);
    }
  }

  // Cancel a Pending/Confirmed booking. The server checks ownership and
  // state; the dashboard is refreshed from the API afterwards.
  async function cancelBooking(booking: AnyData) {
    const id = String(booking.id || booking._id || "");
    if (!id || cancelling) return;
    if (!window.confirm("Cancel this booking? This cannot be undone.")) return;
    setCancelling(true);
    setError("");
    setSuccess("");
    try {
      await request(`/api/bookings/${id}/cancel`, token, { method: "PATCH" });
      setSuccess("Your booking has been cancelled.");
      await loadDashboard();
    } catch (err: AnyData) {
      setError(err.message || "Could not cancel this booking.");
    } finally {
      setCancelling(false);
    }
  }

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return; // guard against a double click before re-render
    if (!bookingPackage || !eventDate || !location.trim() || guests < 1) {
      setError("Please complete all required booking fields.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    if (!requestIdRef.current) requestIdRef.current = makeRequestId();
    const idempotencyKey = requestIdRef.current;

    try {
      const result = await request("/api/bookings", token, {
        method: "POST",
        body: JSON.stringify({
          packageId: bookingPackage,
          eventDate,
          guests: Number(guests),
          location,
          notes,
          requestId: idempotencyKey,
        }),
      });

      setSuccess(
        result.duplicate
          ? "This booking was already submitted — no duplicate was created."
          : "Your booking request was submitted successfully!"
      );
      requestIdRef.current = makeRequestId();
      setBookingPackage("");
      setEventDate("");
      setGuests(50);
      setLocation("");
      setNotes("");
      await loadDashboard();
      setActive("My Bookings");
    } catch (err: AnyData) {
      setError(err.message || "Booking could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  const userName =
    user?.name || user?.fullName || user?.username || "Customer";
  const initials = userName
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const normalizeBooking = (b: AnyData) => ({
    ...b,
    id: b._id || b.id || b.bookingId || "Booking",
    event: b.eventType || b.event || b.packageName || b.package?.name || "Catering Event",
    packageName: b.packageName || b.package?.name || "Catering Package",
    date: dateText(b.eventDate || b.date),
    guests: Number(b.guests || 0),
    amount: Number(b.totalPrice || b.amount || 0),
    status: b.status || "Pending",
  });

  const normalizedBookings = bookings.map(normalizeBooking);

  const bookingQuery = bookingSearch.trim().toLowerCase();
  const filteredBookings = normalizedBookings.filter((b) => {
    const haystack =
      `${b.event || ""} ${b.packageName || ""} ${b.location || ""} ${b.id || ""}`.toLowerCase();
    const matchesSearch = !bookingQuery || haystack.includes(bookingQuery);
    const matchesStatus = statusFilter === "All" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <main className="customer-shell">
      <aside className="customer-sidebar">
        <Link href="/" className="customer-brand">
          <span className="customer-brand-icon">C</span>
          <span>CaterPro<small>CUSTOMER PORTAL</small></span>
        </Link>

        <p className="customer-menu-label">MY ACCOUNT</p>

        <nav className="customer-nav">
          {menu.map(([name, icon]) => (
            <button
              key={name}
              onClick={() => setActive(name)}
              className={active === name ? "customer-nav-item active" : "customer-nav-item"}
            >
              <span>{icon}</span>{name}
            </button>
          ))}
        </nav>

        <div className="customer-sidebar-bottom">
          <div className="customer-help">
            <span>✦</span>
            <strong>Need help?</strong>
            <p>Our team is ready to help with your event.</p>
            <a href="/contact">Contact Support →</a>
          </div>
          <div className="customer-user">
            <div className="customer-avatar">{initials}</div>
            <div><strong>{userName}</strong><small>Customer Account</small></div>
            <button onClick={logout} title="Logout">↪</button>
          </div>
        </div>
      </aside>

      <section className="customer-main">
        <header className="customer-topbar">
          <div>
            <p className="customer-breadcrumb">My Account / <strong>{active}</strong></p>
            <h1>{active}</h1>
          </div>
          <div className="customer-top-actions">
            <Link href="/packages" className="customer-browse-link">Explore Packages ↗</Link>
            <button className="customer-notification" aria-label="Notifications">♧</button>
            <div className="customer-avatar">{initials}</div>
          </div>
        </header>

        {error && (
          <div role="alert" style={{ background: "#fff0ed", color: "#a52b20", padding: 14, borderRadius: 10, marginBottom: 16 }}>
            {error}
            <button onClick={() => setError("")} style={{ float: "right" }}>✕</button>
          </div>
        )}

        {success && (
          <div style={{ background: "#e9f8ed", color: "#176b45", padding: 14, borderRadius: 10, marginBottom: 16 }}>
            {success}
            <button onClick={() => setSuccess("")} style={{ float: "right" }}>✕</button>
          </div>
        )}

        {payBanner && (
          <div
            role="alert"
            style={{
              background: payBanner.kind === "success" ? "#e9f8ed" : "#fff7e6",
              color: payBanner.kind === "success" ? "#176b45" : "#8a5a00",
              padding: 14,
              borderRadius: 10,
              marginBottom: 16,
            }}
          >
            {payBanner.text}
            <button onClick={() => setPayBanner(null)} style={{ float: "right" }}>✕</button>
          </div>
        )}

        {loading ? (
          <div className="customer-panel customer-subpage">
            <p>Loading your CaterPro account...</p>
          </div>
        ) : (
          <>
            {active === "Overview" && (
              <>
                <section className="customer-welcome">
                  <div>
                    <span className="customer-eyebrow">YOUR CATERPRO ACCOUNT</span>
                    <h2>Welcome back, {userName}! 👋</h2>
                    <p>Let&apos;s make your next celebration unforgettable.</p>
                  </div>
                  <button onClick={() => setActive("Browse Packages")}>Explore Packages ↗</button>
                </section>

                <section className="customer-stats">
                  <article className="customer-stat-card">
                    <span className="customer-stat-icon">▣</span>
                    <p>Total Bookings</p><h3>{bookings.length}</h3>
                    <small>All your event bookings</small>
                  </article>
                  <article className="customer-stat-card">
                    <span className="customer-stat-icon">◷</span>
                    <p>Upcoming Events</p><h3>{upcoming}</h3>
                    <small className="customer-green">Ready to celebrate</small>
                  </article>
                  <article className="customer-stat-card">
                    <span className="customer-stat-icon">✓</span>
                    <p>Completed Events</p><h3>{completed}</h3>
                    <small>Successfully completed</small>
                  </article>
                  <article className="customer-stat-card">
                    <span className="customer-stat-icon">৳</span>
                    <p>Total Spending</p><h3>{money(totalSpending)}</h3>
                    <small>Successful payments</small>
                  </article>
                </section>

                <section className="customer-panel customer-upcoming">
                  <div className="customer-panel-heading">
                    <div><h3>Your Next Celebration</h3><p>Upcoming event details</p></div>
                    {nextBooking && <span className="customer-badge">{nextBooking.status}</span>}
                  </div>
                  {nextBooking ? (
                    <div className="customer-event-card">
                      <div className="customer-event-icon">♛</div>
                      <div className="customer-event-info">
                        <span className="customer-eyebrow">UPCOMING EVENT</span>
                        <h2>{normalizeBooking(nextBooking).event}</h2>
                        <p>{normalizeBooking(nextBooking).packageName} · {normalizeBooking(nextBooking).date}</p>
                        <div className="customer-event-meta">
                          <span>♙ {nextBooking.guests} Guests</span>
                          <span>{money(nextBooking.totalPrice)}</span>
                        </div>
                      </div>
                      <button onClick={() => { window.location.href = `/booking/${encodeURIComponent(String(nextBooking._id || nextBooking.id || nextBooking.bookingId))}`; }}>View Details →</button>
                    </div>
                  ) : (
                    <p>No upcoming events yet. Explore packages to create your first booking.</p>
                  )}
                </section>

                <section className="customer-panel">
                  <div className="customer-panel-heading">
                    <div><h3>Recent Bookings</h3><p>Your latest catering reservations</p></div>
                    <button className="customer-text-button" onClick={() => setActive("My Bookings")}>View All →</button>
                  </div>
                  <BookingList items={normalizedBookings.slice(0, 3)} onSelect={(booking) => { window.location.href = `/booking/${encodeURIComponent(String(booking.id || booking._id))}`; }} onCancel={cancelBooking} busy={cancelling} />
                </section>
              </>
            )}

            {active === "Browse Packages" && (
              <section className="customer-subpage">
                <div className="customer-page-intro">
                  <span className="customer-eyebrow">FIND YOUR PERFECT MENU</span>
                  <h2>Explore Catering Packages</h2>
                  <p>Discover packages for your special occasions.</p>
                </div>
                <input className="customer-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search packages..." />

                <div className="customer-package-grid">
                  {filteredPackages.map((p) => (
                    <article className="customer-package-card" key={p._id || p.id || p.name}>
                      <div className="customer-package-icon">♛</div>
                      <span className="customer-package-category">{p.category}</span>
                      <h3>{p.name}</h3>
                      <p>{p.description || "A delicious catering experience for your special occasion."}</p>
                      <div className="customer-package-bottom">
                        <strong>{money(p.price)} <small>/ person</small></strong>
                        <button onClick={() => { setBookingPackage(p._id || p.id); setActive("New Booking"); }}>Book Now →</button>
                      </div>
                    </article>
                  ))}
                  {filteredPackages.length === 0 && <p>No packages found. Please try again later.</p>}
                </div>
              </section>
            )}

            {active === "New Booking" && (
              <section className="customer-panel customer-subpage">
                <div className="customer-panel-heading">
                  <div><h3>Create a Booking</h3><p>Submit your event details. The server calculates the total price.</p></div>
                </div>
                <form onSubmit={createBooking} style={{ display: "grid", gap: 16, maxWidth: 650 }}>
                  <label>Package
                    <select required value={bookingPackage} onChange={(e) => setBookingPackage(e.target.value)} className="customer-search">
                      <option value="">Select a package</option>
                      {packages.map((p) => <option key={p._id || p.id} value={p._id || p.id}>{p.name} — {money(p.price)} / person</option>)}
                    </select>
                  </label>
                  <label>Event date
                    <input required type="date" min={new Date().toISOString().split("T")[0]} value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="customer-search" />
                  </label>
                  <label>Number of guests
                    <input required type="number" min="1" value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="customer-search" />
                  </label>
                  <label>Event location
                    <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Enter event venue/address" className="customer-search" />
                  </label>
                  <label>Additional notes
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any special requirements..." className="customer-search" rows={4} />
                  </label>
                  <button type="submit" disabled={submitting} className="customer-back-button">
                    {submitting ? "Submitting..." : "Submit Booking Request →"}
                  </button>
                  <button type="button" onClick={() => setActive("Browse Packages")} className="customer-text-button">Cancel</button>
                </form>
              </section>
            )}

            {active === "My Bookings" && (
              <section className="customer-panel customer-subpage">
                <div className="customer-panel-heading">
                  <div><h3>My Bookings</h3><p>Track all your catering reservations.</p></div>
                  <button className="customer-text-button" onClick={() => setActive("Browse Packages")}>+ New Booking</button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                  <input
                    className="customer-search"
                    style={{ flex: "1 1 240px" }}
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search by event, package or location..."
                  />
                  <select
                    className="customer-search"
                    style={{ flex: "0 1 200px" }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    {["All", "Pending", "Confirmed", "Rejected", "Preparation", "In Progress", "Completed", "Cancelled"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <BookingList items={filteredBookings} onSelect={(booking) => { window.location.href = `/booking/${encodeURIComponent(String(booking.id || booking._id))}`; }} onCancel={cancelBooking} busy={cancelling} />
              </section>
            )}

            {active === "Booking Details" && selectedBooking && (
              <section className="customer-panel customer-subpage">
                <div className="customer-panel-heading">
                  <div><h3>Booking Details</h3><p>Reservation information and event summary.</p></div>
                  <span className="customer-badge">{selectedBooking.status}</span>
                </div>
                <div className="customer-detail-grid">
                  <div><small>BOOKING ID</small><strong>{selectedBooking.id}</strong></div>
                  <div><small>EVENT TYPE</small><strong>{selectedBooking.event}</strong></div>
                  <div><small>PACKAGE</small><strong>{selectedBooking.packageName}</strong></div>
                  <div><small>EVENT DATE</small><strong>{selectedBooking.date}</strong></div>
                  <div><small>GUESTS</small><strong>{selectedBooking.guests}</strong></div>
                  <div><small>TOTAL AMOUNT</small><strong>{money(selectedBooking.amount)}</strong></div>
                  <div><small>LOCATION</small><strong>{selectedBooking.location || "Not provided"}</strong></div>
                  <div><small>PAYMENT STATUS</small><strong>{selectedBooking.paymentStatus || "Unpaid"}</strong></div>
                  <div><small>PRICE PER GUEST</small><strong>{money(selectedBooking.pricePerGuest || 0)}</strong></div>
                </div>

                {selectedBooking.status === "Completed" && (
                  <div style={{ marginTop: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                    {(selectedBooking.paymentStatus || "Unpaid") === "Paid" ? (
                      <span className="customer-badge completed">Paid — thank you</span>
                    ) : (
                      <>
                        <button
                          className="customer-back-button"
                          disabled={paying}
                          onClick={() => payNow(String(selectedBooking.id || selectedBooking._id))}
                        >
                          {paying ? "Redirecting to gateway..." : `Pay ${money(selectedBooking.amount)} securely →`}
                        </button>
                        <small style={{ color: "#68766e" }}>
                          One-time full payment after service completion, via SSLCommerz.
                        </small>
                      </>
                    )}
                  </div>
                )}

                <button className="customer-back-button" onClick={() => setActive("My Bookings")}>← Back to Bookings</button>
              </section>
            )}

            {active === "Payment History" && (
              <section className="customer-panel customer-subpage">
                <div className="customer-panel-heading">
                  <div><h3>Payment History</h3><p>Your payment records and transaction status.</p></div>
                </div>
                {payments.length === 0 ? <p>No payment records found.</p> : payments.map((p, i) => (
                  <div className="customer-payment-row" key={p._id || p.id || i}>
                    <div>
                      <strong>{p.booking?.packageName || p.booking?.event || p.bookingId || "Booking Payment"}</strong>
                      <small>
                        {dateText(p.createdAt || p.date)}
                        {p.tranId ? ` · Ref ${p.tranId}` : ""}
                        {p.bankName ? ` · ${p.bankName}` : ""}
                      </small>
                    </div>
                    <strong>{money(p.amount || p.totalAmount)}</strong>
                    <span className="customer-badge">{p.status || "Pending"}</span>
                  </div>
                ))}
                <p style={{ marginTop: 16 }}>Payments are due only after service completion.</p>
              </section>
            )}

            {active === "My Profile" && (
              <section className="customer-panel customer-subpage">
                <div className="customer-panel-heading"><div><h3>My Profile</h3><p>Your account information.</p></div></div>
                <div className="customer-profile">
                  <div className="customer-profile-avatar">{initials}</div>
                  <div><h2>{userName}</h2><p>Customer Account</p></div>
                </div>
                <div className="customer-detail-grid">
                  <div><small>FULL NAME</small><strong>{userName}</strong></div>
                  <div><small>EMAIL ADDRESS</small><strong>{user?.email || "Not available"}</strong></div>
                  <div><small>ACCOUNT TYPE</small><strong>{user?.role || "Customer"}</strong></div>
                  <div><small>MEMBERSHIP</small><strong>CaterPro Customer</strong></div>
                </div>
                <div className="customer-coming-soon">Profile editing will be available in a future update.</div>
                <button onClick={logout} className="customer-back-button">Logout</button>
              </section>
            )}
          </>
        )}

        <footer className="customer-footer">© 2026 CaterPro. Customer Portal.</footer>
      </section>
    </main>
  );
}

function BookingList({ items, onSelect, onCancel, busy }: {
  items: AnyData[];
  onSelect: (booking: AnyData) => void;
  onCancel?: (booking: AnyData) => void;
  busy?: boolean;
}) {
  if (!items.length) {
    return <p style={{ padding: 16 }}>No bookings found. Explore packages to create your first booking.</p>;
  }

  return (
    <div className="customer-booking-list">
      {items.map((b) => (
        <div className="customer-booking-row" key={b.id}>
          <div className="customer-booking-icon">▣</div>
          <div className="customer-booking-info">
            <strong>{b.event}</strong>
            <small>{b.id} · {b.packageName} · {b.date}</small>
          </div>
          <strong className="customer-booking-amount">{money(b.amount)}</strong>
          <span className={`customer-badge ${String(b.status).toLowerCase().replaceAll(" ", "-")}`}>{b.status}</span>
          {onCancel && ["Pending", "Confirmed"].includes(String(b.status)) && (
            <button
              onClick={() => onCancel(b)}
              disabled={busy}
              style={{ color: "#a33", fontWeight: 700 }}
            >
              {busy ? "Working..." : "Cancel"}
            </button>
          )}
          <button onClick={() => onSelect(b)}>Details →</button>
        </div>
      ))}
    </div>
  );
}




