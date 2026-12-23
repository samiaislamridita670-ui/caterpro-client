"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type PackageItem = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  description: string;
  menu?: string[];
};

const fallbackImages = [
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=900",
  "https://images.unsplash.com/photo-1511578314322-379afb476865?w=900",
  "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900",
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=900"
];

// Sort labels -> the whitelisted values the API accepts (anything else falls
// back to "newest" on the server).
const SORT_PARAMS: Record<string, string> = {
  default: "newest",
  low: "price-low",
  high: "price-high",
};

const PER_PAGE = 9; // must match the API's limit so pages stay consistent

export default function PackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Search, category, sort and pagination all run through the API: the
  // server validates and clamps every query parameter (page/limit bounds,
  // escaped search regex, whitelisted sort keys) and returns pagination
  // metadata. The request is debounced and cancelled on every change.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (category && category !== "All") params.set("category", category);
        params.set("sort", SORT_PARAMS[sort] || "newest");
        params.set("page", String(currentPage));
        params.set("limit", String(PER_PAGE));

        const response = await fetch(`${API}/api/packages?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load packages");

        const meta = data.pagination || {};
        const pages = Math.max(1, Number(meta.pages) || 1);
        setPackages(Array.isArray(data.data) ? data.data : []);
        setTotal(Number(meta.total) || 0);
        setTotalPages(pages);
        // Filters changed under us: snap back to the last real page
        if (currentPage > pages) setCurrentPage(pages);
      } catch (err) {
        if (!(err instanceof DOMException) || err.name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Unable to load packages.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300); // debounce keystrokes

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, sort, currentPage, reloadKey]);

  const startIndex = (currentPage - 1) * PER_PAGE;
  const currentPackages = packages;

  return (
    <>
      <Navbar />
      <main>
        <section className="page-hero">
          <span className="eyebrow">Discover Our Menus</span>
          <h1>Catering Packages</h1>
          <p>Find the perfect food package for weddings, birthdays, corporate events and more.</p>
        </section>

        <section className="section">
          <div className="container">
            <div className="filter-bar">
              <input className="field" value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} placeholder="Search packages..." />
              <select className="field" value={category} onChange={e => { setCategory(e.target.value); setCurrentPage(1); }}>
                <option>All</option>
                <option>Wedding</option>
                <option>Corporate</option>
                <option>Birthday</option>
                <option>Family</option>
                <option>Private Dinner</option>
                <option>Other</option>
              </select>
              <select className="field" value={sort} onChange={e => { setSort(e.target.value); setCurrentPage(1); }}>
                <option value="default">Sort: Default</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>

            {loading && <p>Loading packages from CaterPro database...</p>}
            {error && (
              <div className="form-message" style={{ textAlign: "center" }}>
                <p>{error}</p>
                <button className="btn btn-primary" onClick={() => setReloadKey(k => k + 1)}>Try Again</button>
              </div>
            )}

            {!loading && !error && (
              <>
                <p style={{ color: "var(--muted)", marginBottom: 25 }}>
                  Showing {total === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + PER_PAGE, total)} of {total} packages
                </p>

                <div className="package-grid">
                  {currentPackages.map((item, index) => (
                    <article className="package-card" key={item._id}>
                      <img className="package-image" src={item.image || fallbackImages[index % fallbackImages.length]} alt={item.name} />
                      <div className="package-body">
                        <span className="package-category">{item.category}</span>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <p><strong>Sample Menu:</strong><br />{(item.menu || []).join(" · ")}</p>
                        <div className="package-bottom">
                          <span className="price">৳{item.price.toLocaleString("en-BD")}<small> / person</small></span>
                          <Link href={`/packages/${item._id}`} className="btn btn-primary">View Details</Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {total === 0 && <p style={{ textAlign: "center", padding: 50 }}>No packages found.</p>}

                {totalPages > 1 && (
                  <div className="package-pagination">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>← Previous</button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button key={page} className={currentPage === page ? "active" : ""} onClick={() => setCurrentPage(page)}>{page}</button>
                    ))}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}>Next →</button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
