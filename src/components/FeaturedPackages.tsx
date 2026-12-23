"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type FeaturedPackage = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  description: string;
};

const fallbackImages = [
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=900",
  "https://images.unsplash.com/photo-1511578314322-379afb476865?w=900",
  "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900",
  "https://images.unsplash.com/photo-1547592180-85f173990554?w=900",
];

// Live "Featured Packages" row: the cards come from the same public API the
// packages page uses, so the homepage always shows real database records.
// Loading, error and empty states are explicit; nothing is invented.
export default function FeaturedPackages() {
  const [items, setItems] = useState<FeaturedPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    // Note: loading/error are reset by the retry handler (setState inside an
    // effect body is disallowed); the initial state already is loading=true.
    fetch(`${API}/api/packages?limit=3&sort=newest`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load packages");
        setItems(Array.isArray(data.data) ? data.data : []);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setError(err?.message || "Unable to load featured packages.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  if (loading) {
    return <p style={{ color: "var(--muted)" }}>Loading featured packages...</p>;
  }

  if (error) {
    return (
      <div className="form-message" style={{ textAlign: "center" }}>
        <p>{error}</p>
        <button
          className="btn btn-primary"
          onClick={() => {
            setError("");
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p style={{ textAlign: "center", padding: "30px 0" }}>
        No packages available yet. <Link href="/packages" style={{ color: "var(--burgundy)", fontWeight: 700 }}>Browse all packages →</Link>
      </p>
    );
  }

  return (
    <div className="package-grid">
      {items.map((item, index) => (
        <article className="package-card" key={item._id}>
          <img
            className="package-image"
            src={item.image || fallbackImages[index % fallbackImages.length]}
            alt={item.name}
          />
          <div className="package-body">
            <span className="package-category">{item.category}</span>
            <h3>{item.name}</h3>
            <p>{item.description}</p>
            <div className="package-bottom">
              <span className="price">
                ৳{Number(item.price || 0).toLocaleString("en-BD")}
                <small> / person</small>
              </span>
              <Link href={`/packages/${item._id}`} style={{ color: "var(--burgundy)", fontWeight: 700 }}>
                Explore →
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
