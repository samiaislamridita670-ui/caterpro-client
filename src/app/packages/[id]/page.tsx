"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type PackageDetail = {
  name?: string;
  category?: string;
  price?: number;
  image?: string;
  description?: string;
  menu?: string[];
};

export default function PackageDetailsPage() {
  const params = useParams();
  const id = String(params.id || "");
  const [item, setItem] = useState<PackageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    fetch(`${API}/api/packages/${id}`)
      .then(async (res) => {
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || "Package not found");
        setItem(result.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <>
      <Navbar />
      <main className="section">
        <div className="container">
          <Link href="/packages" className="btn btn-outline">
            ← All Packages
          </Link>

          {loading && <p>Loading package details...</p>}
          {error && <p role="alert">{error}</p>}

          {item && (
            <article className="form-card" style={{ maxWidth: 850, margin: "35px auto" }}>
              <img
                src={item.image || "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1200"}
                alt={item.name}
                style={{ width: "100%", maxHeight: 420, objectFit: "cover", borderRadius: 14 }}
              />
              <span className="eyebrow">{item.category}</span>
              <h1>{item.name}</h1>
              <p>{item.description || "A special catering experience by CaterPro."}</p>
              <h2>Sample Menu</h2>
              {item.menu?.length ? (
                <ul>{item.menu.map((food: string, i: number) => <li key={i}>{food}</li>)}</ul>
              ) : <p>Contact our team for menu details.</p>}
              <h2>৳{Number(item.price).toLocaleString("en-BD")} / person</h2>
              <p>Your booking total will be calculated using the package price and number of guests.</p>
              <Link href="/login" className="btn btn-primary">
                Login to Book This Package →
              </Link>
            </article>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}