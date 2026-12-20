import Link from "next/link";

export default function Navbar() {
  return (
    <header className="site-header">
      <div className="container navbar">
        <Link href="/" className="logo">◉ Cater<span>Pro</span></Link>
        <nav className="nav-links">
          <Link href="/">Home</Link>
          <Link href="/packages">Packages</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="nav-actions">
          <Link href="/login">Sign In</Link>
          <Link href="/register" className="btn btn-primary">Get Started</Link>
        </div>
      </div>
    </header>
  );
}
