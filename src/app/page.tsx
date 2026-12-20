import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const packages = [
  {
    name: "Wedding Celebration",
    category: "WEDDING",
    price: "৳850",
    image: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=900",
    description: "An elegant dining experience for your unforgettable wedding day."
  },
  {
    name: "Corporate Events",
    category: "CORPORATE",
    price: "৳650",
    image: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=900",
    description: "Professional catering for meetings, conferences and business events."
  },
  {
    name: "Birthday Celebration",
    category: "BIRTHDAY",
    price: "৳500",
    image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900",
    description: "Delicious food and beautiful moments for special celebrations."
  }
];

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <section className="hero">
          <div className="container">
            <div className="hero-content">
              <span className="eyebrow">✧ Premium Catering, Beautifully Managed</span>
              <h1>Unforgettable Events Begin at the <span>Table.</span></h1>
              <p>From intimate celebrations to grand gatherings, CaterPro pairs world-class menus with flawless service. Discover curated packages and book in minutes.</p>
              <div className="hero-actions">
                <Link href="/packages" className="btn btn-primary">Explore Packages →</Link>
                <Link href="/register" className="btn btn-outline">Plan My Event</Link>
              </div>
              <div className="stats">
                <div className="stat"><strong>1,200+</strong><span>EVENTS CATERED</span></div>
                <div className="stat"><strong>98%</strong><span>FIVE-STAR REVIEWS</span></div>
                <div className="stat"><strong>15</strong><span>YEARS OF CRAFT</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container section-heading center">
            <span className="eyebrow">Discover Our Collection</span>
            <h2>Catering for Every Occasion</h2>
            <p>Five signature categories, one standard of excellence.</p>
          </div>
        </section>

        <section className="section section-soft">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">Our Signature Menus</span>
              <h2>Featured Packages</h2>
              <p>Our most requested menus, loved by hosts and guests alike.</p>
              <Link href="/packages" style={{color:"var(--burgundy)",fontWeight:700}}>View all packages →</Link>
            </div>
            <div className="package-grid">
              {packages.map(item => (
                <article className="package-card" key={item.name}>
                  <img className="package-image" src={item.image} alt={item.name}/>
                  <div className="package-body">
                    <span className="package-category">{item.category}</span>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <div className="package-bottom">
                      <span className="price">{item.price}<small> / person</small></span>
                      <Link href="/packages" style={{color:"var(--burgundy)",fontWeight:700}}>Explore →</Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container split">
            <img className="split-image" src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1100" alt="Elegant catering table"/>
            <div>
              <span className="eyebrow">The CaterPro Difference</span>
              <h2 style={{font:"700 43px 'Playfair Display',serif"}}>Service That Anticipates Every Need</h2>
              <div className="feature"><div className="feature-icon">♨</div><div><h3>Master Chefs</h3><p>Award-winning culinary teams crafting menus around your vision.</p></div></div>
              <div className="feature"><div className="feature-icon">▦</div><div><h3>Seamless Planning</h3><p>Dedicated catering managers handle every detail from tasting to teardown.</p></div></div>
              <div className="feature"><div className="feature-icon">◇</div><div><h3>Transparent Pricing</h3><p>Per-guest pricing you can trust. Pay only after your event succeeds.</p></div></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="assistant-banner">
              <div>
                <h2>✧ Not sure where to start?</h2>
                <p>Ask our catering assistant. Get package recommendations that fit your event, guest count and budget.</p>
              </div>
              <Link href="/assistant" className="btn" style={{background:"var(--gold)",color:"var(--green-dark)"}}>Ask the Assistant →</Link>
            </div>
          </div>
        </section>

        <section className="cta">
          <h2>Ready to host something remarkable?</h2>
          <p>Create a free account, reserve your date, and pay only after your event is complete.</p>
          <div className="hero-actions" style={{justifyContent:"center"}}>
            <Link href="/register" className="btn btn-primary">Create Account</Link>
            <Link href="/about" className="btn btn-outline-dark">Learn More</Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
