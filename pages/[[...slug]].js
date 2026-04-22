export default function FallbackPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily: "Inter, system-ui, sans-serif",
        background: "#0a0a0f",
        color: "#fff",
      }}
    >
      <div style={{ textAlign: "center", padding: "2rem" }}>
        <h1 style={{ marginBottom: "0.75rem" }}>Page not found</h1>
        <p style={{ marginBottom: "1.25rem", color: "#9ca3af" }}>
          Use the main routes: /, /courses, /business, /app
        </p>
        <a href="/" style={{ color: "#a855f7", textDecoration: "none" }}>
          Back to home
        </a>
      </div>
    </main>
  );
}
