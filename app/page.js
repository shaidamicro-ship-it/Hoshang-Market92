
export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      padding: "30px",
      direction: "rtl",
      fontFamily: "Arial"
    }}>
      <header style={{
        background: "#14532d",
        color: "white",
        padding: "25px",
        borderRadius: "16px",
        textAlign: "center"
      }}>
        <h1>هۆشەنگ مارکێت</h1>
        <p>بەخێربێیت بۆ سیستەمی بەڕێوەبردنی مارکێت</p>
      </header>

      <h2 style={{ marginTop: "30px" }}>داشبۆرد</h2>

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
        gap: "15px"
      }}>
        {[
          "بەرهەمەکان",
          "فرۆشتن",
          "کڕین",
          "کڕیارەکان",
          "قەرزەکان",
          "خەرجییەکان"
        ].map((item) => (
          <div key={item} style={{
            background: "white",
            padding: "25px 12px",
            borderRadius: "14px",
            textAlign: "center",
            fontWeight: "bold",
            boxShadow: "0 2px 8px #0001"
          }}>
            {item}
          </div>
        ))}
      </section>

      <footer style={{
        textAlign: "center",
        marginTop: "40px",
        color: "#64748b"
      }}>
        هۆشەنگ مارکێت © 2026
      </footer>
    </main>
  );
}
