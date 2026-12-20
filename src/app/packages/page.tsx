"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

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

export default function PackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/packages?limit=50`)
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load packages");
        setPackages(data.data || []);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let result = packages.filter(item =>
      item.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "All" || item.category === category)
    );

    if (sort === "low") result = [...result].sort((a, b) => a.price - b.price);
    if (sort === "high") result = [...result].sort((a, b) => b.price - a.price);

    return result;
  }, [packages, search, category, sort]);

  const perPage = 3;
  const totalPages = Math.ceil(filtered.length / perPage);
  const startIndex = (currentPage - 1) * perPage;
  const currentPackages = filtered.slice(startIndex, startIndex + perPage);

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
              </select>
              <select className="field" value={sort} onChange={e => { setSort(e.target.value); setCurrentPage(1); }}>
                <option value="default">Sort: Default</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>

            {loading && <p>Loading packages from CaterPro database...</p>}
            {error && <p className="form-message">{error}</p>}

            {!loading && !error && (
              <>
                <p style={{ color: "var(--muted)", marginBottom: 25 }}>
                  Showing {filtered.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + perPage, filtered.length)} of {filtered.length} packages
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

                {filtered.length === 0 && <p style={{ textAlign: "center", padding: 50 }}>No packages found.</p>}

                {totalPages > 1 && (
                  <div className="package-pagination">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>← Previous</button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button key={page} className={currentPage === page ? "active" : ""} onClick={() => setCurrentPage(page)}>{page}</button>
                    ))}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next →</button>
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

