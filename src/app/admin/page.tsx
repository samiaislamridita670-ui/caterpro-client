"use client";

import { useCallback, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const menus = [
  ["Overview", "◫"],
  ["Customers", "♙"],
  ["Managers", "♟"],
  ["Packages", "▤"],
  ["Bookings", "▣"],
  ["Transactions", "৳"],
  ["Analytics", "▥"],
  ["Settings", "⚙"],
];

const STATUSES = ["Pending", "Confirmed", "Rejected", "Preparation", "In Progress", "Completed", "Cancelled"];
const CATEGORIES = ["Wedding", "Corporate", "Birthday", "Private Dinner", "Other"];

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

const emptyPkgForm = () => ({
  name: "",
  category: "Wedding",
  price: "",
  description: "",
  menu: "",
  active: true,
});

// Extract an array from the various API response shapes
function pick<T>(data: unknown, keys: string[]): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  const record = data as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value;
    const nested = record.data as Record<string, unknown> | null | undefined;
    const nestedValue = nested?.[key];
    if (Array.isArray(nestedValue)) return nestedValue;
  }
  if (Array.isArray(record.data)) return record.data;
  return [];
}

function money(value: unknown) {
  return `৳${Number(value || 0).toLocaleString("en-BD")}`;
}

function dateText(value: unknown) {
  if (!value) return "—";
  const d = new Date(value as string | number | Date);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString();
}

type ApiPayload = Record<string, unknown>;

interface RequestOptions {
  method?: string;
  body?: string;
  headers?: Record<string, string>;
}

interface CurrentUser {
  name?: string;
  email?: string;
  role?: string;
  active?: boolean;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role?: string;
  active?: boolean;
  createdAt?: string;
}

interface StatsData {
  revenue?: number;
  bookings?: number;
  packages?: number;
  customers?: number;
  managers?: number;
  payments?: number;
  paidPayments?: number;
  pendingValue?: number;
  recentBookings?: Booking[];
  bookingsByStatus?: Record<string, number>;
}

interface Pkg {
  _id: string;
  name: string;
  category?: string;
  price?: number | string;
  description?: string;
  menu?: string[];
  active?: boolean;
}

interface Booking {
  _id: string;
  status: string;
  customerName?: string;
  customerEmail?: string;
  customer?: { name?: string; email?: string };
  packageName?: string;
  package?: { name?: string };
  eventDate?: string;
  guests?: number | string;
  location?: string;
  totalPrice?: number | string;
}

interface Payment {
  _id: string;
  bookingId?: string;
  amount?: number;
  method?: string;
  status?: string;
  createdAt?: string;
}

const card = "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm";

function Stat({ title, amount, icon }: { title: string; amount: number | string; icon: string }) {
  return (
    <div className={card}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <span className="rounded-xl bg-emerald-50 p-3 text-xl text-emerald-700">{icon}</span>
      </div>
      <p className="mt-4 text-3xl font-bold text-gray-900">{amount}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed p-10 text-center text-gray-500">{text}</div>;
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>{headers.map((h: string) => <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("Overview");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [busy, setBusy] = useState(false);
  const [pkgError, setPkgError] = useState("");
  const [editing, setEditing] = useState<Pkg | null>(null); // package being edited
  const [form, setForm] = useState(emptyPkgForm());

  const token = typeof window !== "undefined"
    ? localStorage.getItem("caterpro_token")
    : null;

  const request = useCallback(async (url: string, options: RequestOptions = {}): Promise<ApiPayload> => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      localStorage.removeItem("caterpro_token");
      localStorage.removeItem("caterpro_user");
      window.location.href = "/login";
      throw new Error("Session expired. Please log in again.");
    }

    if (!response.ok) {
      if (url.startsWith("/api/auth/me") && response.status === 403) {
        window.location.href = "/";
        throw new Error("Redirecting...");
      }
      throw new Error(data.message || "Request failed");
    }

    return data;
  }, [token]);

  const loadData = useCallback(async (silent = false) => {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [me, analytics, userData, packageData, bookingData, paymentData] =
        await Promise.all([
          request("/api/auth/me"),
          request("/api/admin/analytics"),
          request("/api/admin/users"),
          request("/api/packages?limit=100&all=true"),
          request("/api/bookings"),
          request("/api/payments")
        ]);

      const currentUser = (me.user || me) as CurrentUser;
      if (currentUser.role && currentUser.role !== "admin") {
        window.location.href = "/";
        return;
      }

      setUser(currentUser);
      setStats((analytics.data || analytics || null) as StatsData | null);
      setUsers(pick<AdminUser>(userData, ["users"]));
      setPackages(pick<Pkg>(packageData, ["packages"]));
      setBookings(pick<Booking>(bookingData, ["bookings"]));
      setPayments(pick<Payment>(paymentData, ["payments"]));
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (!silent) setError(message || "Unable to load dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [request, token]);

  useEffect(() => {
    queueMicrotask(() => { loadData(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(action: () => Promise<void>, successMessage?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      if (successMessage) setNotice(successMessage);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(message || "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(id: string, role: string, name: string) {
    if (!confirm(`Change ${name}'s role to ${role}?`)) {
      await loadData(true); // reset the select
      return;
    }
    await run(async () => {
      await request(`/api/admin/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role })
      });
      await loadData(true);
    }, `Role updated to ${role}.`);
  }

  async function changeUserStatus(id: string, active: boolean, name: string) {
    if (!confirm(`${active ? "Activate" : "Deactivate"} ${name}'s account?`)) {
      await loadData(true);
      return;
    }
    await run(async () => {
      await request(`/api/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active })
      });
      await loadData(true);
    }, active ? "Account activated." : "Account deactivated.");
  }

  async function deleteUser(id: string, name: string) {
    if (!confirm(`Permanently delete ${name}? This cannot be undone.`)) return;
    await run(async () => {
      await request(`/api/admin/users/${id}`, { method: "DELETE" });
      await loadData(true);
    }, "User deleted.");
  }

  function validateForm(): string {
    if (!form.name.trim()) return "Package name is required.";
    if (form.name.trim().length > 120) return "Package name must be 120 characters or fewer.";
    if (!form.category) return "Category is required.";
    const price = Number(form.price);
    if (!Number.isFinite(price) || price <= 0) return "Price must be a positive number.";
    if (form.description.length > 2000) return "Description must be 2000 characters or fewer.";
    const items = form.menu.split(",").map((m) => m.trim()).filter(Boolean);
    if (items.length > 100) return "Too many menu items (max 100).";
    return "";
  }

  async function addPackage(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setPkgError(validationError);
      return;
    }
    setPkgError("");
    await run(async () => {
      await request("/api/packages", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          menu: form.menu.split(",").map((item) => item.trim()).filter(Boolean)
        })
      });
      setForm(emptyPkgForm());
      await loadData(true);
    }, "Package created successfully!");
  }

  function openEdit(pkg: Pkg) {
    setPkgError("");
    setEditing(pkg);
    setForm({
      name: pkg.name || "",
      category: pkg.category || "Wedding",
      price: String(pkg.price ?? ""),
      description: pkg.description || "",
      menu: Array.isArray(pkg.menu) ? pkg.menu.join(", ") : "",
      active: pkg.active !== false,
    });
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setPkgError(validationError);
      return;
    }
    setPkgError("");
    await run(async () => {
      await request(`/api/packages/${(editing as Pkg)._id}`, {
        method: "PUT",
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          menu: form.menu.split(",").map((item) => item.trim()).filter(Boolean)
        })
      });
      setEditing(null);
      setForm(emptyPkgForm());
      await loadData(true);
    }, "Package updated successfully!");
  }

  async function deletePackage(id: string, name: string) {
    if (!confirm(`Delete the package "${name}"? This cannot be undone.`)) return;
    await run(async () => {
      await request(`/api/packages/${id}`, { method: "DELETE" });
      await loadData(true);
    }, "Package deleted.");
  }

  async function updateBooking(id: string, status: string) {
    if (!confirm(`Change booking status to "${status}"?`)) {
      await loadData(true);
      return;
    }
    await run(async () => {
      await request(`/api/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      await loadData(true);
    }, `Booking status changed to ${status}.`);
  }

  function logout() {
    localStorage.removeItem("caterpro_token");
    localStorage.removeItem("caterpro_user");
    window.location.href = "/login";
  }

  const q = search.trim().toLowerCase();

  const filteredUsers = users.filter((u) =>
    `${u.name || ""} ${u.email || ""}`.toLowerCase().includes(q)
  );

  const filteredPackages = packages.filter((p) =>
    `${p.name || ""} ${p.category || ""}`.toLowerCase().includes(q)
  );

  const filteredBookings = bookings.filter((b) => {
    const haystack =
      `${b.customerName || b.customer?.name || ""} ` +
      `${b.customerEmail || b.customer?.email || ""} ` +
      `${b.packageName || b.package?.name || ""} ` +
      `${b.location || ""} ${b.status || ""}`.toLowerCase();
    const matchesSearch = haystack.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "All" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredPayments = payments.filter((p) =>
    `${p.bookingId || ""} ${p.status || ""} ${p.method || ""}`.toLowerCase().includes(q)
  );

  const customers = users.filter((u) => u.role === "customer");
  const managers = users.filter((u) => u.role === "manager");

  const totalRevenue = stats?.revenue ?? 0;
  const totalBookings = stats?.bookings ?? bookings.length;
  const totalPackages = stats?.packages ?? packages.length;
  const totalCustomers = stats?.customers ?? customers.length;
  const totalManagers = stats?.managers ?? managers.length;

  const recentBookings =
    stats?.recentBookings?.length ? stats.recentBookings : bookings.slice(0, 5);

  const statusBreakdown: Record<string, number> =
    stats?.bookingsByStatus ||
    STATUSES.reduce((acc, s) => {
      acc[s] = bookings.filter((b) => b.status === s).length;
      return acc;
    }, {} as Record<string, number>);

  const button = "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
  const buttonGhost = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50";
  const input = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-emerald-600";
  const danger = "rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50";

  function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
      Pending: "bg-yellow-100 text-yellow-800",
      Confirmed: "bg-blue-100 text-blue-800",
      Rejected: "bg-red-100 text-red-700",
      Preparation: "bg-purple-100 text-purple-800",
      "In Progress": "bg-indigo-100 text-indigo-800",
      Completed: "bg-green-100 text-green-800",
      Cancelled: "bg-gray-200 text-gray-600",
    };
    return (
      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${styles[status] || "bg-gray-100 text-gray-700"}`}>
        {status}
      </span>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-50 text-emerald-800">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
        <p className="text-sm font-semibold">Loading CaterPro Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 md:flex">
      <aside className="w-full shrink-0 bg-[#123c30] p-5 text-white md:min-h-screen md:w-64">
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold">CaterPro</h1>
          <p className="mt-1 text-xs text-emerald-200">ADMINISTRATION PANEL</p>
        </div>

        <nav className="grid grid-cols-2 gap-2 md:block md:space-y-2">
          {menus.map(([name, icon]) => (
            <button
              key={name}
              onClick={() => { setTab(name); setSearch(""); setStatusFilter("All"); }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${tab === name ? "bg-emerald-600 font-bold text-white" : "text-emerald-100 hover:bg-white/10"}`}
            >
              <span>{icon}</span>{name}
            </button>
          ))}
        </nav>

        <button onClick={logout} className="mt-8 w-full rounded-xl border border-white/20 px-4 py-3 text-left text-sm hover:bg-white/10">
          ↪ Sign Out
        </button>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Pages / {tab}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-gray-900">{tab}</h2>
            <p className="mt-1 text-sm text-gray-500">Manage your catering business from one place.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
            <div className="rounded-xl border bg-white px-4 py-2">
              <p className="text-sm font-bold">{user?.name || "Administrator"}</p>
              <p className="text-xs text-gray-500">Super Admin</p>
            </div>
          </div>
        </header>

        {notice && (
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {notice}
            <button onClick={() => setNotice("")} className="ml-3 font-bold underline">Dismiss</button>
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button onClick={() => loadData()} className="ml-3 font-bold underline">Retry</button>
          </div>
        )}

        {tab === "Overview" && (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat title="Total Customers" amount={totalCustomers} icon="♙" />
              <Stat title="Total Managers" amount={totalManagers} icon="♟" />
              <Stat title="Total Packages" amount={totalPackages} icon="▤" />
              <Stat title="Total Bookings" amount={totalBookings} icon="▣" />
            </div>

            <div className="mb-6 grid gap-4 md:grid-cols-2">
              <Stat title="Total Revenue" amount={money(totalRevenue)} icon="৳" />
              <Stat title="Transactions" amount={stats?.payments ?? payments.length} icon="⇄" />
            </div>

            <section className={`${card} mb-6`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold">Recent Bookings</h3>
                <button onClick={() => setTab("Bookings")} className="text-sm font-semibold text-emerald-700">View all →</button>
              </div>
              {recentBookings.length === 0 ? <Empty text="No bookings available yet." /> : (
                <Table headers={["Customer", "Package", "Event Date", "Guests", "Total", "Status"]}>
                  {recentBookings.slice(0, 5).map((b, i) => (
                    <tr key={b._id || i}>
                      <td className="px-4 py-3">{b.customerName || b.customer?.name || "Customer"}</td>
                      <td className="px-4 py-3">{b.packageName || b.package?.name || "—"}</td>
                      <td className="px-4 py-3">{dateText(b.eventDate)}</td>
                      <td className="px-4 py-3">{b.guests || "—"}</td>
                      <td className="px-4 py-3">{money(b.totalPrice)}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.status || "Pending"} /></td>
                    </tr>
                  ))}
                </Table>
              )}
            </section>
          </>
        )}

        {(tab === "Customers" || tab === "Managers") && (
          <section className={card}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold">{tab} Management</h3>
              <input className={`${input} max-w-xs`} placeholder="Search name or email..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {filteredUsers.filter(u => u.role === (tab === "Customers" ? "customer" : "manager")).length === 0
              ? <Empty text={`No ${tab.toLowerCase()} found.`} /> : (
              <Table headers={["Name", "Email", "Role", "Status", "Joined", "Actions"]}>
                {filteredUsers.filter(u => u.role === (tab === "Customers" ? "customer" : "manager")).map((u, i) => (
                  <tr key={u._id || i}>
                    <td className="px-4 py-3 font-semibold">{u.name || "Unnamed"}</td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        className={input}
                        value={u.role}
                        disabled={busy}
                        onChange={e => changeRole(u._id, e.target.value, u.name || u.email)}
                      >
                        <option value="customer">Customer</option>
                        <option value="manager">Manager</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => changeUserStatus(u._id, u.active === false, u.name || u.email)}
                        disabled={busy}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${u.active === false ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}
                      >
                        {u.active === false ? "Inactive" : "Active"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{dateText(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteUser(u._id, u.name || u.email)} disabled={busy} className={danger}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </section>
        )}

        {tab === "Packages" && (
          <>
            <section className={`${card} mb-6`}>
              <h3 className="mb-4 text-lg font-bold">Create New Package</h3>
              <form onSubmit={addPackage} className="grid gap-3 md:grid-cols-2">
                <input required className={input} placeholder="Package name" value={form.name} onChange={e => setForm({...form, name:e.target.value})} />
                <select className={input} value={form.category} onChange={e => setForm({...form, category:e.target.value})}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <input required min="1" step="0.01" type="number" className={input} placeholder="Price per guest (BDT)" value={form.price} onChange={e => setForm({...form, price:e.target.value})} />
                <input className={input} placeholder="Menu items separated by commas" value={form.menu} onChange={e => setForm({...form, menu:e.target.value})} />
                <textarea className={`${input} md:col-span-2`} placeholder="Package description" value={form.description} onChange={e => setForm({...form, description:e.target.value})} />
                {pkgError && <p className="text-sm text-red-600 md:col-span-2">{pkgError}</p>}
                <div><button className={button} disabled={busy}>+ Create Package</button></div>
              </form>
            </section>

            <section className={card}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold">All Packages ({packages.length})</h3>
                <input className={`${input} max-w-xs`} placeholder="Search packages..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              {filteredPackages.length === 0 ? <Empty text="No packages found." /> : (
                <Table headers={["Package", "Category", "Price / Guest", "Visibility", "Actions"]}>
                  {filteredPackages.map((p, i) => (
                    <tr key={p._id || i}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.name}</p>
                        <p className="max-w-md truncate text-xs text-gray-500">{p.description}</p>
                      </td>
                      <td className="px-4 py-3">{p.category}</td>
                      <td className="px-4 py-3">{money(p.price)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.active === false ? "bg-gray-200 text-gray-600" : "bg-green-100 text-green-700"}`}>
                          {p.active === false ? "Hidden" : "Visible"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(p)} disabled={busy} className={buttonGhost}>Edit</button>
                          <button onClick={() => deletePackage(p._id, p.name)} disabled={busy} className={danger}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
              )}
            </section>
          </>
        )}

        {tab === "Bookings" && (
          <section className={card}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold">All Booking Requests ({filteredBookings.length}{filteredBookings.length !== bookings.length ? ` of ${bookings.length}` : ""})</h3>
              <div className="flex flex-wrap gap-2">
                <input className={`${input} max-w-xs`} placeholder="Search customer, package, location..." value={search} onChange={e => setSearch(e.target.value)} />
                <select className={`${input} w-auto`} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="All">All statuses</option>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            {filteredBookings.length === 0 ? <Empty text="No bookings found." /> : (
              <Table headers={["Customer", "Package", "Event Date", "Guests", "Location", "Total", "Status", "Update Status"]}>
                {filteredBookings.map((b, i) => {
                  const allowed = TRANSITIONS[b.status] || STATUSES;
                  return (
                    <tr key={b._id || i}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{b.customerName || b.customer?.name || "Customer"}</p>
                        <p className="text-xs text-gray-500">{b.customerEmail || b.customer?.email || ""}</p>
                      </td>
                      <td className="px-4 py-3">{b.packageName || b.package?.name || "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{dateText(b.eventDate)}</td>
                      <td className="px-4 py-3">{b.guests || "—"}</td>
                      <td className="px-4 py-3">{b.location || "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold">{money(b.totalPrice)}</td>
                      <td className="px-4 py-3"><StatusBadge status={b.status || "Pending"} /></td>
                      <td className="px-4 py-3">
                        <select
                          className={input}
                          value={b.status || "Pending"}
                          disabled={busy}
                          onChange={e => updateBooking(b._id, e.target.value)}
                        >
                          {allowed.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </section>
        )}

        {tab === "Transactions" && (
          <section className={card}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold">Payment Transactions ({filteredPayments.length}{filteredPayments.length !== payments.length ? ` of ${payments.length}` : ""})</h3>
              <input className={`${input} max-w-xs`} placeholder="Search booking, status, method..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {filteredPayments.length === 0 ? <Empty text="No payment records available." /> : (
              <Table headers={["Booking", "Amount", "Method", "Status", "Date"]}>
                {filteredPayments.map((p, i) => (
                  <tr key={p._id || i}>
                    <td className="px-4 py-3 font-mono text-xs">{String(p.bookingId || "-").slice(-10)}</td>
                    <td className="px-4 py-3 font-semibold">{money(p.amount)}</td>
                    <td className="px-4 py-3">{p.method || "Manual"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.status === "Paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-800"}`}>
                        {p.status || "Pending"}
                      </span>
                    </td>
                    <td className="px-4 py-3">{dateText(p.createdAt)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </section>
        )}

        {tab === "Analytics" && (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Stat title="Total Revenue" amount={money(totalRevenue)} icon="৳" />
              <Stat title="Total Bookings" amount={totalBookings} icon="▣" />
              <Stat title="Paid Transactions" amount={stats?.paidPayments ?? payments.filter(p => p.status === "Paid").length} icon="✓" />
              <Stat title="Customers" amount={totalCustomers} icon="♙" />
              <Stat title="Managers" amount={totalManagers} icon="♟" />
              <Stat title="Packages" amount={totalPackages} icon="▤" />
            </div>
            <section className={`${card} mt-6`}>
              <h3 className="mb-3 font-bold">Booking Status Summary</h3>
              {STATUSES.map(s => {
                const count = statusBreakdown[s] || 0;
                const pct = totalBookings > 0 ? Math.round((count / totalBookings) * 100) : 0;
                return (
                  <div key={s} className="border-b py-3 text-sm">
                    <div className="flex justify-between">
                      <span>{s}</span>
                      <strong>{count} ({pct}%)</strong>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-100">
                      <div className="h-1.5 rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {typeof stats?.pendingValue === "number" && (
                <p className="mt-4 text-sm text-gray-500">
                  Pending booking value: <strong className="text-gray-800">{money(stats.pendingValue)}</strong>
                </p>
              )}
            </section>
          </>
        )}

        {tab === "Settings" && (
          <section className={`${card} max-w-xl`}>
            <h3 className="mb-5 text-lg font-bold">Administrator Profile</h3>
            <div className="space-y-3 text-sm">
              <p><span className="text-gray-500">Name:</span> <strong>{user?.name || "Administrator"}</strong></p>
              <p><span className="text-gray-500">Email:</span> <strong>{user?.email || "-"}</strong></p>
              <p><span className="text-gray-500">Role:</span> <strong>{user?.role || "admin"}</strong></p>
              <p><span className="text-gray-500">Account status:</span> <strong>{user?.active === false ? "Inactive" : "Active"}</strong></p>
            </div>
            <div className="mt-6 flex gap-3">
              <button onClick={() => loadData(true)} className={buttonGhost}>↻ Refresh Data</button>
              <button onClick={logout} className={button}>Sign Out</button>
            </div>
          </section>
        )}

        <footer className="mt-10 border-t pt-5 text-center text-xs text-gray-400">
          CaterPro Administration Panel · {new Date().getFullYear()}
        </footer>
      </main>

      {/* Edit Package Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Edit Package</h3>
              <button onClick={() => { setEditing(null); setPkgError(""); }} className="text-xl text-gray-400 hover:text-gray-700">✕</button>
            </div>
            <form onSubmit={savePackage} className="grid gap-3">
              <label className="text-xs font-semibold text-gray-500">
                Package name *
                <input className={`${input} mt-1`} value={form.name} onChange={e => setForm({...form, name:e.target.value})} required />
              </label>
              <label className="text-xs font-semibold text-gray-500">
                Category *
                <select className={`${input} mt-1`} value={form.category} onChange={e => setForm({...form, category:e.target.value})}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-gray-500">
                Price per guest (BDT) *
                <input className={`${input} mt-1`} type="number" min="1" step="0.01" value={form.price} onChange={e => setForm({...form, price:e.target.value})} required />
              </label>
              <label className="text-xs font-semibold text-gray-500">
                Description
                <textarea className={`${input} mt-1`} rows={3} value={form.description} onChange={e => setForm({...form, description:e.target.value})} />
              </label>
              <label className="text-xs font-semibold text-gray-500">
                Menu items (comma separated)
                <input className={`${input} mt-1`} value={form.menu} onChange={e => setForm({...form, menu:e.target.value})} />
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={form.active} onChange={e => setForm({...form, active:e.target.checked})} />
                Visible to customers
              </label>
              {pkgError && <p className="text-sm text-red-600">{pkgError}</p>}
              <div className="mt-2 flex justify-end gap-3">
                <button type="button" onClick={() => { setEditing(null); setPkgError(""); }} className={buttonGhost}>Cancel</button>
                <button type="submit" disabled={busy} className={button}>{busy ? "Saving..." : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
