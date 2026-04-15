"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Github } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Error caught by error boundary:", error);
  }, [error]);

  const isDev = process.env.NODE_ENV === "development";

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", backgroundColor: "#0a0a0a", color: "#ffffff", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", padding: "2rem", maxWidth: "500px" }}>
          <div style={{ marginBottom: "2rem" }}>
            <AlertTriangle size={100} color="#ef4444" strokeWidth={1.5} style={{ opacity: 0.9 }} />
          </div>
          
          <h1 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem", color: "#e5e7eb" }}>
            Something went wrong
          </h1>
          
          <p style={{ color: "#9ca3af", marginBottom: "2rem", lineHeight: 1.6 }}>
            We encountered an unexpected error. Our team has been notified and is investigating.
          </p>

          {isDev && error.message && (
            <div style={{ 
              backgroundColor: "#1f1f1f", 
              border: "1px solid #2d2d2d", 
              borderRadius: "0.5rem", 
              padding: "1rem", 
              marginBottom: "2rem", 
              textAlign: "left",
              fontSize: "0.8rem",
              fontFamily: "monospace",
              color: "#9ca3af",
              wordBreak: "break-word",
            }}>
              <strong style={{ color: "#ef4444" }}>Error:</strong> {error.message}
              {error.digest && (
                <div style={{ marginTop: "0.5rem" }}>
                  <strong style={{ color: "#6366f1" }}>Digest:</strong> {error.digest}
                </div>
              )}
            </div>
          )}
          
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={reset}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem 1.5rem",
                backgroundColor: "#6366f1",
                color: "#ffffff",
                border: "none",
                borderRadius: "0.5rem",
                fontWeight: 500,
                cursor: "pointer",
                transition: "background-color 0.2s",
              }}
            >
              <RefreshCw size={18} />
              Retry
            </button>
            
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem 1.5rem",
                backgroundColor: "transparent",
                color: "#9ca3af",
                textDecoration: "none",
                borderRadius: "0.5rem",
                fontWeight: 500,
                border: "1px solid #2d2d2d",
              }}
            >
              Go Home
            </Link>
          </div>
          
          <p style={{ marginTop: "2rem", fontSize: "0.875rem", color: "#4b5563" }}>
            If this keeps happening,{" "}
            <a
              href="https://github.com/issues"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#6366f1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
            >
              <Github size={14} />
              Report an issue
            </a>
          </p>
        </div>
      </body>
    </html>
  );
}