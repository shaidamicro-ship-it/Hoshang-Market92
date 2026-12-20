
"use client";

const sections = [
  "کاڵاکان",
  "دابینکەران",
  "تێبینی",
  "ژمێریاری",
];

export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      padding: "24px",
      direction: "rtl",
      fontFamily: "Arial",
      color: "#14532d",
    }}>
      <h1 style={{ textAlign: "center" }}>هۆشەنگ مارکێت</h1>
      <h2>بەخێربێیت</h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "12px",
      }}>
        {sections.map((section) => (
          <a
            key={section}
            href={section === "کاڵاکان" ? "/products" : "#"}
            style={{
              padding: "25px 10px",
              background: "#14532d",
              color: "white",
              borderRadius: "12px",
              textAlign: "center",
              textDecoration: "none",
              fontSize: "18px",
            }}
          >
            {section}
          </a>
        ))}
      </div>
    </main>
  );
}
