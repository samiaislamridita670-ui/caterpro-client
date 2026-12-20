import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo" style={{color:"white"}}>
              ◉ Cater<span>Pro</span>
            </Link>
            <p>Premium catering for weddings, corporate events and private celebrations. Crafted menus, flawless service, unforgettable moments.</p>
          </div>
          <div>
            <h3>Quick Links</h3>
            <div className="footer-links">
              <Link href="/">Home</Link>
              <Link href="/packages">Packages</Link>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/login">Sign In</Link>
            </div>
          </div>
          <div>
            <h3>Contact</h3>
            <p>☎ +880 1700-000000</p>
            <p>✉ hello@caterpro.com</p>
            <p>⌖ Dhaka, Bangladesh</p>
          </div>
        </div>
        <div className="copyright">© 2026 CaterPro. All rights reserved.</div>
      </div>
    </footer>
  );
}
