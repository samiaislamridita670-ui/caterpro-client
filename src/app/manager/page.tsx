"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const menu = [
  ["Overview", "◫"],
  ["My Packages", "▤"],
  ["Booking Requests", "▣"],
  ["Event Progress", "◷"],
  ["Payments", "৳"],
  ["Customers", "♙"],
  ["My Profile", "⚙"],
];

// Mirror of the server-side booking transition rules
const TRANSITIONS: Record<string, string[]> = {
  Pending: ["Pending", "Confirmed", "Rejected", "Cancelled"],
  Confirmed: ["Pending", "Confirmed", "Preparation", "In Progress", "Completed", "Rejected", "Cancelled"],
  Preparation: ["Pending", "Confirmed", "Preparation", "In Progress", "Completed", "Rejected", "Cancelled"],
  "In Progress": ["Pending", "Confirmed", "Preparation", "In Progress", "Completed", "Rejected", "Cancelled"],
  Completed: ["Completed"],
  Rejected: ["Rejected", "Pending"],
  Cancelled: ["Cancelled", "Pending"],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Data = any;

function arr(data: Data, keys: string[] = []): Data[] {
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
  if (!value) return "Not set";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" });
}

async function api(path: string, token: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || "API request failed");
  return data;
}

function normalizeBooking(b: Data) {
  return {
    ...b,
    id: b._id || b.id || b.bookingId || "",
    customer: b.customer?.name || b.customerName || b.user?.name || b.customer?.email || "Customer",
    event: b.eventType || b.event || b.packageName || b.package?.name || "Catering Event",
    date: dateText(b.eventDate || b.date),
    guests: Number(b.guests || 0),
    amount: Number(b.totalPrice || b.amount || 0),
    status: b.status || "Pending",
  };
}

export default function ManagerDashboard() {
  const [active, setActive] = useState("Overview");
  const [bookings, setBookings] = useState<Data[]>([]);
  const [packages, setPackages] = useState<Data[]>([]);
  const [payments, setPayments] = useState<Data[]>([]);
  const [user, setUser] = useState<Data>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("All");
  const [bookingPage, setBookingPage] = useState(1);
  const [packageName, setPackageName] = useState("");
  const [category, setCategory] = useState("Wedding");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [menuItems, setMenuItems] = useState("");
  const [editingId, setEditingId] = useState("");
  const [pkgSearch, setPkgSearch] = useState("");

  const token = typeof window !== "undefined"
    ? localStorage.getItem("caterpro_token") || ""
    : "";

  async function loadData() {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Role check first: only managers (and admins) may open this workspace.
      // The API enforces the same rule server-side - this gate just keeps
      // customers from staring at an empty panel.
      const me = await api("/api/auth/me", token);
      const userData = me.user || me.data?.user || me.data || me;
      if (userData.role !== "manager" && userData.role !== "admin") {
        setForbidden(true);
        return;
      }
      setUser(userData);

      const [bookingData, packageData] = await Promise.all([
        api("/api/bookings", token),
        api("/api/packages?limit=100", token),
      ]);

      setBookings(arr(bookingData, ["bookings", "results"]));
      setPackages(arr(packageData, ["packages", "results"]));

      // Payments are scoped to this manager's bookings server-side; a failure
      // here must not take down the rest of the dashboard.
      try {
        const paymentData = await api("/api/payments", token);
        setPayments(arr(paymentData, ["payments", "transactions", "results"]));
      } catch {
        setPayments([]);
      }
    } catch (e: Data) {
      if (/login required|invalid or expired/i.test(String(e.message || ""))) {
        localStorage.removeItem("caterpro_token");
        localStorage.removeItem("caterpro_user");
        window.location.href = "/login";
        return;
      }
      setError(e.message || "Unable to load manager dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, []);

  const normalized = useMemo(() => bookings.map(normalizeBooking), [bookings]);

  const filteredBookings = normalized.filter((b) => {
    const q = bookingSearch.toLowerCase();
    const matches =
      b.id.toLowerCase().includes(q) ||
      b.customer.toLowerCase().includes(q) ||
      b.event.toLowerCase().includes(q);
    return matches && (bookingStatus === "All" || b.status === bookingStatus);
  });

  const BOOKINGS_PER_PAGE = 5;
  const totalBookingPages = Math.max(1, Math.ceil(filteredBookings.length / BOOKINGS_PER_PAGE));
  const paginatedBookings = filteredBookings.slice(
    (bookingPage - 1) * BOOKINGS_PER_PAGE,
    bookingPage * BOOKINGS_PER_PAGE
  );

  const pending = normalized.filter((b) => b.status === "Pending").length;
  const completed = normalized.filter((b) => b.status === "Completed").length;
  const inProgress = normalized.filter((b) => ["Preparation", "In Progress"].includes(b.status)).length;
  const revenue = payments
    .filter((p) => String(p.status).toLowerCase() === "paid")
    .reduce((sum, p) => sum + Number(p.amount || p.totalAmount || 0), 0);

  const managerName = user?.name || user?.fullName || "Catering Manager";
  const initials = managerName.split(" ").map((x: string) => x[0]).join("").slice(0, 2).toUpperCase();

  async function updateBooking(id: string, status: string) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api(`/api/bookings/${id}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setSuccess(`Booking status updated to ${status}.`);
      await loadData();
    } catch (e: Data) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function createPackage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const payload = JSON.stringify({
        name: packageName,
        category,
        price: Number(price),
        description,
        menu: menuItems.split(",").map((x) => x.trim()).filter(Boolean),
      });
      if (editingId) {
        await api(`/api/packages/${editingId}`, token, { method: "PUT", body: payload });
        setSuccess("Package updated successfully.");
      } else {
        await api("/api/packages", token, { method: "POST", body: payload });
        setSuccess("Package created successfully.");
      }
      setEditingId("");
      setPackageName("");
      setPrice("");
      setDescription("");
      setMenuItems("");
      await loadData();
    } catch (e: Data) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(p: Data) {
    setEditingId(p._id || p.id);
    setPackageName(p.name || "");
    setCategory(p.category || "Wedding");
    setPrice(String(p.price ?? ""));
    setDescription(p.description || "");
    setMenuItems(Array.isArray(p.menu) ? p.menu.join(", ") : "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId("");
    setPackageName("");
    setPrice("");
    setDescription("");
    setMenuItems("");
  }

  async function deletePackage(id: string) {
    if (!window.confirm("Are you sure you want to delete this package?")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/packages/${id}`, token, { method: "DELETE" });
      setSuccess("Package deleted successfully.");
      await loadData();
    } catch (e: Data) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem("caterpro_token");
    localStorage.removeItem("caterpro_user");
    window.location.href = "/login";
  }

  const customers = Array.from(
    new Map(
      bookings.map((b) => {
        const customer = b.customer || b.user || {};
        const email = customer.email || b.customerEmail || b.customerId || b._id;
        return [email, {
          name: customer.name || b.customerName || "Customer",
          email: customer.email || b.customerEmail || "Not available",
        }];
      })
    ).values()
  );

  // Only packages owned by this manager can be edited or deleted
  const myId = String(user?.id || "");
  const pkgQuery = pkgSearch.trim().toLowerCase();
  const myPackages = packages.filter((p) => {
    const owned = String(p.managerId || "") === myId;
    const matches = !pkgQuery ||
      `${p.name || ""} ${p.category || ""}`.toLowerCase().includes(pkgQuery);
    return owned && matches;
  });
  const myPackageCount = packages.filter(
    (p) => String(p.managerId || "") === myId
  ).length;

  return (
    <main className="manager-shell">
      <aside className="manager-sidebar">
        <Link href="/" className="manager-brand">
          <span className="manager-brand-icon">C</span>
          <span>CaterPro<small>MANAGER PANEL</small></span>
        </Link>

        <p className="manager-menu-label">WORKSPACE</p>

        <nav className="manager-nav">
          {menu.map(([name, icon]) => (
            <button key={name} onClick={() => setActive(name)}
              className={active === name ? "manager-nav-item active" : "manager-nav-item"}>
              <span>{icon}</span>{name}
              {name === "Booking Requests" && pending > 0 && <small>{pending}</small>}
            </button>
          ))}
        </nav>

        <div className="manager-sidebar-bottom">
          <div className="manager-help">
            <span>✦</span>
            <strong>Need assistance?</strong>
            <p>Contact the CaterPro admin team whenever you need help.</p>
            <a href="/contact">Get Support →</a>
          </div>
          <div className="manager-user">
            <div className="manager-avatar">{initials}</div>
            <div><strong>{managerName}</strong><small>Manager Account</small></div>
            <button onClick={logout} title="Logout">↪</button>
          </div>
        </div>
      </aside>

      <section className="manager-main">
        <header className="manager-topbar">
          <div>
            <p className="manager-breadcrumb">Workspace / <strong>{active}</strong></p>
            <h1>{active}</h1>
          </div>
          <div className="manager-top-actions">
            <span className="manager-date">◷ {new Date().toLocaleDateString("en-BD", { month: "long", year: "numeric" })}</span>
            <button className="manager-notification" aria-label="Notifications">♧</button>
            <div className="manager-avatar">{initials}</div>
          </div>
        </header>

        {error && <div role="alert" style={{ background: "#fff0ed", color: "#a52b20", padding: 14, borderRadius: 10, marginBottom: 16 }}>{error}<button onClick={() => setError("")} style={{ float: "right" }}>✕</button></div>}
        {success && <div style={{ background: "#e9f8ed", color: "#176b45", padding: 14, borderRadius: 10, marginBottom: 16 }}>{success}<button onClick={() => setSuccess("")} style={{ float: "right" }}>✕</button></div>}

        {forbidden ? (
          <section className="manager-panel manager-subpage" style={{ textAlign: "center", padding: "48px 24px" }}>
            <h2>Access denied</h2>
            <p style={{ margin: "12px auto 24px", maxWidth: 460, color: "#68766e" }}>
              The manager workspace is reserved for catering managers. Your
              account does not have access to this area.
            </p>
            <button
              className="manager-accept"
              onClick={() => { window.location.href = "/customer"; }}
            >
              Go to My Dashboard →
            </button>
          </section>
        ) : loading ? (
          <section className="manager-panel manager-subpage"><p>Loading manager workspace...</p></section>
        ) : (
          <>
            {active === "Overview" && (
              <>
                <section className="manager-welcome">
                  <div>
                    <span className="manager-eyebrow">YOUR WORKSPACE</span>
                    <h2>Welcome back, {managerName}! 👋</h2>
                    <p>Here is an overview of your catering operations.</p>
                  </div>
                  <button onClick={() => setActive("Booking Requests")}>Review Bookings ↗</button>
                </section>

                <section className="manager-stats">
                  <article className="manager-stat-card">
                    <span className="manager-stat-icon">৳</span>
                    <p>Total Revenue</p><h3>{money(revenue)}</h3>
                    <small className="manager-positive">Successful payments</small>
                  </article>
                  <article className="manager-stat-card">
                    <span className="manager-stat-icon">▣</span>
                    <p>Total Bookings</p><h3>{bookings.length}</h3>
                    <small className="manager-positive">Database records</small>
                  </article>
                  <article className="manager-stat-card">
                    <span className="manager-stat-icon">◷</span>
                    <p>Pending Requests</p><h3>{pending}</h3>
                    <small className="manager-neutral">Requires your attention</small>
                  </article>
                  <article className="manager-stat-card">
                    <span className="manager-stat-icon">✓</span>
                    <p>Completed Events</p><h3>{completed}</h3>
                    <small className="manager-positive">Successfully completed</small>
                  </article>
                </section>

                <section className="manager-content-grid">
                  <article className="manager-panel manager-revenue">
                    <div className="manager-panel-heading">
                      <div><h3>Booking Overview</h3><p>Current event status summary</p></div>
                      <span className="manager-tag">{bookings.length} total</span>
                    </div>
                    <div style={{ padding: 20 }}>
                      <div className="manager-status-row"><i className="confirmed-dot" /> Completed <strong>{completed}</strong></div>
                      <div className="manager-status-row"><i className="progress-dot" /> In Progress <strong>{inProgress}</strong></div>
                      <div className="manager-status-row"><i className="pending-dot" /> Pending <strong>{pending}</strong></div>
                    </div>
                  </article>
                  <article className="manager-panel manager-event-summary">
                    <div className="manager-panel-heading"><div><h3>Workspace Summary</h3><p>Current database records</p></div></div>
                    <div className="manager-status-total">{myPackageCount} <span>Packages</span></div>
                    <div className="manager-status-row">Customers <strong>{customers.length}</strong></div>
                    <div className="manager-status-row">Payments <strong>{payments.length}</strong></div>
                  </article>
                </section>

                <section className="manager-panel manager-bookings-panel">
                  <div className="manager-panel-heading">
                    <div><h3>Recent Booking Requests</h3><p>Manage your latest customer bookings</p></div>
                    <button className="manager-text-button" onClick={() => setActive("Booking Requests")}>View All →</button>
                  </div>
                  <BookingTable bookings={normalized.slice(0, 5)} onUpdate={updateBooking} busy={busy} />
                </section>
              </>
            )}

            {active === "Booking Requests" && (
              <section className="manager-panel manager-bookings-panel manager-subpage">
                <div className="manager-panel-heading">
                  <div><h3>Booking Requests</h3><p>Review and respond to customer booking requests.</p></div>
                </div>
                <div className="manager-booking-filters">
                  <input type="search" placeholder="Search by booking ID, customer or event..."
                    value={bookingSearch} onChange={(e) => { setBookingSearch(e.target.value); setBookingPage(1); }} />
                  <select value={bookingStatus} onChange={(e) => { setBookingStatus(e.target.value); setBookingPage(1); }}>
                    {["All", "Pending", "Confirmed", "Rejected", "Preparation", "In Progress", "Completed", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="manager-booking-results">
                  Showing {filteredBookings.length ? (bookingPage - 1) * BOOKINGS_PER_PAGE + 1 : 0}
                  {" - "}{Math.min(bookingPage * BOOKINGS_PER_PAGE, filteredBookings.length)}
                  {" of "}{filteredBookings.length} bookings
                </div>
                <BookingTable bookings={paginatedBookings} onUpdate={updateBooking} busy={busy} />
                {filteredBookings.length === 0 ? <p className="manager-no-bookings">No matching bookings found.</p> : (
                  <div className="manager-booking-pagination">
                    <button disabled={bookingPage === 1} onClick={() => setBookingPage((p) => p - 1)}>← Previous</button>
                    <span>Page {bookingPage} of {totalBookingPages}</span>
                    <button disabled={bookingPage >= totalBookingPages} onClick={() => setBookingPage((p) => p + 1)}>Next →</button>
                  </div>
                )}
              </section>
            )}

            {active === "Event Progress" && (
              <section className="manager-panel manager-subpage">
                <div className="manager-panel-heading"><div><h3>Event Progress</h3><p>Update the current stage of your events.</p></div></div>
                {normalized.filter((b) => !["Pending", "Rejected", "Cancelled"].includes(b.status)).map((b) => {
                  const allowed = (TRANSITIONS[b.status] || ["Confirmed", "Preparation", "In Progress", "Completed"])
                    .filter((s) => !["Rejected", "Cancelled"].includes(s));
                  const options = [b.status, ...allowed.filter((s) => s !== b.status)];
                  return (
                    <div className="manager-progress-item" key={b.id}>
                      <div><strong>{b.event}</strong><small>{b.id} · {b.customer}</small></div>
                      <select value={b.status} disabled={busy} onChange={(e) => updateBooking(b.id, e.target.value)}>
                        {options.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  );
                })}
                {normalized.filter((b) => !["Pending", "Rejected", "Cancelled"].includes(b.status)).length === 0 && <p>No active events available.</p>}
              </section>
            )}

            {active === "My Packages" && (
              <section className="manager-panel manager-subpage">
                <div className="manager-panel-heading">
                  <div>
                    <h3>{editingId ? "Edit Package" : "Create Package"}</h3>
                    <p>{editingId ? "Update your package details below." : "Create and manage your own catering packages."}</p>
                  </div>
                  {editingId && <button className="manager-text-button" onClick={cancelEdit}>+ New Package</button>}
                </div>
                <form onSubmit={createPackage} style={{ display: "grid", gap: 12, maxWidth: 650, marginBottom: 30 }}>
                  <input required placeholder="Package name" value={packageName} onChange={(e) => setPackageName(e.target.value)} className="manager-booking-filters" />
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="manager-booking-filters">
                    {["Wedding", "Corporate", "Birthday", "Private Dinner", "Other"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <input required type="number" min="1" placeholder="Price per person (BDT)" value={price} onChange={(e) => setPrice(e.target.value)} />
                  <textarea required placeholder="Package description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                  <input placeholder="Menu items separated by commas" value={menuItems} onChange={(e) => setMenuItems(e.target.value)} />
                  <div style={{ display: "flex", gap: 10 }}>
                    <button className="manager-accept" disabled={busy} type="submit">{busy ? "Saving..." : editingId ? "Save Changes" : "+ Create Package"}</button>
                    {editingId && <button className="manager-reject" disabled={busy} type="button" onClick={cancelEdit}>Cancel</button>}
                  </div>
                </form>
                <div className="manager-panel-heading">
                  <div><h3>My Packages ({myPackageCount})</h3><p>Only packages you created can be edited or deleted here.</p></div>
                  <input
                    type="search"
                    placeholder="Search my packages..."
                    value={pkgSearch}
                    onChange={(e) => setPkgSearch(e.target.value)}
                    style={{ maxWidth: 260 }}
                  />
                </div>
                <div className="manager-table-wrap">
                  <table className="manager-table">
                    <thead><tr><th>PACKAGE</th><th>CATEGORY</th><th>PRICE / PERSON</th><th>ACTION</th></tr></thead>
                    <tbody>
                      {myPackages.map((p) => (
                        <tr key={p._id || p.id}>
                          <td><strong>{p.name}</strong><small>{p.description}</small></td>
                          <td>{p.category}</td>
                          <td>{money(p.price)}</td>
                          <td>
                            <div className="manager-actions">
                              <button className="manager-accept" disabled={busy} onClick={() => startEdit(p)}>Edit</button>
                              <button className="manager-reject" disabled={busy} onClick={() => deletePackage(p._id || p.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {myPackages.length === 0 && (
                  <p>{myPackageCount === 0
                    ? "You have not created any packages yet. Use the form above to create your first package."
                    : "No packages match your search."}</p>
                )}
              </section>
            )}

            {active === "Payments" && (
              <section className="manager-panel manager-subpage">
                <div className="manager-panel-heading"><div><h3>Payments</h3><p>Payment records from the database.</p></div></div>
                <div className="manager-stats">
                  <article className="manager-stat-card"><p>Total Records</p><h3>{payments.length}</h3></article>
                  <article className="manager-stat-card"><p>Paid Revenue</p><h3>{money(revenue)}</h3></article>
                </div>
                <div className="manager-table-wrap">
                  <table className="manager-table">
                    <thead><tr><th>TRANSACTION</th><th>BOOKING</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr></thead>
                    <tbody>
                      {payments.map((p, i) => (
                        <tr key={p._id || p.id || i}>
                          <td>{p.tranId || p.transactionId || p.valId || "—"}</td>
                          <td>{p.bookingId || p.booking?.bookingId || "—"}</td>
                          <td>{money(p.amount || p.totalAmount)}</td>
                          <td>{p.status || "Pending"}</td>
                          <td>{dateText(p.createdAt || p.date)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {payments.length === 0 && <p>No payment records found.</p>}
                <p style={{ marginTop: 16 }}>
                  Amounts are calculated on the server and confirmed against the
                  SSLCommerz validation API before a booking is marked Paid.
                </p>
              </section>
            )}

            {active === "Customers" && (
              <section className="manager-panel manager-subpage">
                <div className="manager-panel-heading"><div><h3>Customers</h3><p>Customer information from booking records.</p></div></div>
                <div className="manager-table-wrap">
                  <table className="manager-table">
                    <thead><tr><th>CUSTOMER</th><th>EMAIL</th></tr></thead>
                    <tbody>{customers.map((c: Data, i) => <tr key={i}><td>{c.name}</td><td>{c.email}</td></tr>)}</tbody>
                  </table>
                </div>
                {customers.length === 0 && <p>No customer records found.</p>}
              </section>
            )}

            {active === "My Profile" && (
              <section className="manager-panel manager-subpage">
                <div className="manager-panel-heading"><div><h3>My Profile</h3><p>Your manager account information.</p></div></div>
                <div className="manager-user" style={{ padding: 20 }}>
                  <div className="manager-avatar">{initials}</div>
                  <div><strong>{managerName}</strong><small>Manager Account</small></div>
                </div>
                <div className="manager-detail-grid">
                  <p><strong>Name:</strong> {managerName}</p>
                  <p><strong>Email:</strong> {user?.email || "Not available"}</p>
                  <p><strong>Role:</strong> {user?.role || "Manager"}</p>
                </div>
                <button className="manager-reject" onClick={logout}>Logout</button>
              </section>
            )}
          </>
        )}

        <footer className="manager-footer">© 2026 CaterPro. Manager Workspace.</footer>
      </section>
    </main>
  );
}

function BookingTable({ bookings, onUpdate, busy }: {
  bookings: Data[];
  onUpdate: (id: string, status: string) => void;
  busy: boolean;
}) {
  if (!bookings.length) return <p className="manager-no-bookings">No bookings found.</p>;

  return (
    <div className="manager-table-wrap">
      <table className="manager-table">
        <thead><tr><th>BOOKING</th><th>CUSTOMER</th><th>EVENT</th><th>DATE</th><th>GUESTS</th><th>AMOUNT</th><th>STATUS</th><th>ACTION</th></tr></thead>
        <tbody>
          {bookings.map((raw) => {
            const b = normalizeBooking(raw);
            return (
              <tr key={b.id}>
                <td><strong>{b.id.slice(-8)}</strong></td>
                <td>{b.customer}</td><td>{b.event}</td><td>{b.date}</td><td>{b.guests}</td>
                <td className="manager-amount">{money(b.amount)}</td>
                <td><span className={`manager-status ${b.status.toLowerCase().replaceAll(" ", "-")}`}>{b.status}</span></td>
                <td>
                  {b.status === "Pending" ? (
                    <div className="manager-actions">
                      <button className="manager-accept" disabled={busy} onClick={() => onUpdate(b.id, "Confirmed")}>Accept</button>
                      <button className="manager-reject" disabled={busy} onClick={() => onUpdate(b.id, "Rejected")}>Reject</button>
                    </div>
                  ) : <span className="manager-action-done">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}




