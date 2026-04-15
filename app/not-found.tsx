"use client";

import Link from "next/link";
import { Home, Frown } from "lucide-react";

export default function NotFound() {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", backgroundColor: "#0a0a0a", color: "#ffffff", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", padding: "2rem", maxWidth: "500px" }}>
          <div style={{ marginBottom: "2rem" }}>
            <Frown size={120} color="#6366f1" strokeWidth={1} style={{ opacity: 0.8 }} />
          </div>
          
          <h1 style={{ fontSize: "2.5rem", fontWeight: 700, marginBottom: "0.5rem", background: "linear-gradient(135deg, #6366f1, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            404
          </h1>
          
          <h2 style={{ fontSize: "1.5rem", fontWeight: 600, marginBottom: "1rem", color: "#e5e7eb" }}>
            Page not found
          </h2>
          
          <p style={{ color: "#9ca3af", marginBottom: "2rem", lineHeight: 1.6 }}>
            Even AI couldn't find this page. It might have taken a vacation, been deleted, or never existed in the first place.
          </p>
          
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.75rem 1.5rem",
              backgroundColor: "#6366f1",
              color: "#ffffff",
              textDecoration: "none",
              borderRadius: "0.5rem",
              fontWeight: 500,
              transition: "background-color 0.2s",
            }}
          >
            <Home size={18} />
            Back to Dashboard
          </Link>
          
          <p style={{ marginTop: "3rem", fontSize: "0.875rem", color: "#4b5563" }}>
            Lost? Try searching for what you need.
          </p>
        </div>
      </body>
    </html>
  );
}