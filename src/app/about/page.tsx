import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function AboutPage() {
  return (
    <>
      <Navbar/>
      <main>
        <section className="page-hero">
          <span className="eyebrow">Our Story</span>
          <h1>About CaterPro</h1>
          <p>Thoughtful food. Beautiful moments. Exceptional hospitality.</p>
        </section>
        <section className="section">
          <div className="container split">
            <img className="split-image" src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1100" alt="Elegant dining"/>
            <div>
              <span className="eyebrow">Who We Are</span>
              <h2 style={{font:"700 43px 'Playfair Display',serif"}}>Every Great Celebration Deserves Great Food.</h2>
              <p style={{color:"var(--muted)",lineHeight:1.9}}>CaterPro helps hosts plan memorable events through carefully curated menus, thoughtful service and a simple booking experience.</p>
              <p style={{color:"var(--muted)",lineHeight:1.9}}>From weddings and birthdays to corporate gatherings, our goal is to make catering feel effortless and enjoyable.</p>
            </div>
          </div>
        </section>
        <section className="section section-soft">
          <div className="container">
            <div className="section-heading center"><span className="eyebrow">What Matters to Us</span><h2>Our Values</h2></div>
            <div className="info-grid">
              <div className="info-card"><h3>Quality First</h3><p>We believe every menu should be thoughtfully prepared and presented with care.</p></div>
              <div className="info-card"><h3>Seamless Service</h3><p>We aim to make planning and managing catering straightforward for every host.</p></div>
              <div className="info-card"><h3>Honest Pricing</h3><p>Clear per-person pricing helps customers plan with confidence.</p></div>
            </div>
          </div>
        </section>
      </main>
      <Footer/>
    </>
  );
}
