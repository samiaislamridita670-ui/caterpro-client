"use client";

import {useState} from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function ContactPage() {
  const [sent,setSent] = useState(false);

  function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <>
      <Navbar/>
      <main>
        <section className="page-hero">
          <span className="eyebrow">We Would Love to Hear From You</span>
          <h1>Contact Us</h1>
          <p>Have a question or planning an event? Let&apos;s talk.</p>
        </section>
        <section className="section">
          <div className="container split">
            <div>
              <span className="eyebrow">Get in Touch</span>
              <h2 style={{font:"700 42px 'Playfair Display',serif"}}>Let&apos;s Make Your Event Special.</h2>
              <div className="info-card"><h3>☎ Phone</h3><p>+880 1700-000000</p></div>
              <div className="info-card" style={{marginTop:15}}><h3>✉ Email</h3><p>hello@caterpro.com</p></div>
              <div className="info-card" style={{marginTop:15}}><h3>⌖ Location</h3><p>Dhaka, Bangladesh</p></div>
            </div>
            <form className="form-card" style={{margin:"0 auto",width:"100%"}} onSubmit={submit}>
              <h1>Send a Message</h1>
              <div className="form-group"><label>Your Name</label><input className="field" required placeholder="Your name"/></div>
              <div className="form-group"><label>Email Address</label><input className="field" type="email" required placeholder="Your email"/></div>
              <div className="form-group"><label>Subject</label><input className="field" required placeholder="How can we help?"/></div>
              <div className="form-group"><label>Message</label><textarea className="field" rows={5} required placeholder="Write your message..."/></div>
              {sent && <div className="form-message">Thank you! Your message has been prepared. Backend delivery is not connected yet.</div>}
              <button className="btn btn-primary form-submit">Send Message</button>
            </form>
          </div>
        </section>
      </main>
      <Footer/>
    </>
  );
}
