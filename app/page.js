
"use client";

import Link from "next/link";

const sections = [
  { name: "کاڵاکان", icon: "🛒", desc: "بەڕێوەبردنی کاڵاکان", href: "/products" },
  { name: "دابینکەران", icon: "🏢", desc: "زانیاری کۆمپانیاکان", href: "/suppliers" },
  { name: "تێبینی", icon: "📝", desc: "تێبینی و بیرخستنەوەکان", href: "/notes" },
  { name: "ژمێریاری", icon: "🧮", desc: "پارە و حسابات", href: "/accounting" },
];

export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      background: "#f3f7f4",
      padding: "18px",
      direction: "rtl",
      fontFamily: "Arial, sans-serif",
      color: "#173b2b"
    }}>
      <header style={{
        minHeight: "260px",
        backgroundImage: "linear-gradient(rgba(0,35,20,.35), rgba(0,35,20,.55)), url('/images.jpeg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        borderRadius: "22px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        color: "white",
        padding: "25px 15px"
      }}>
        <h1 style={{
          fontSize: "34px",
          margin: "0 0 12px",
          textShadow: "0 2px 8px #000"
        }}>
          هۆشەنگ مارکێت
        </h1>
        <p style={{ fontSize: "17px", textShadow: "0 2px 6px #000" }}>
          سیستەمی بەڕێوەبردنی مارکێت
        </p>
      </header>

      <h2 style={{ marginTop: "28px" }}>بەخێربێیت 🌿</h2>
      <p style={{ color: "#64776b" }}>بەشی دڵخوازت هەڵبژێرە</p>

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: "14px"
      }}>
        {sections.map((item) => (
          <Link key={item.name} href={item.href} style={{
            background: "white",
            border: "1px solid #e1eae3",
            borderRadius: "18px",
            padding: "25px 10px",
            textAlign: "center",
            textDecoration: "none",
            color: "#173b2b",
            boxShadow: "0 3px 12px #00000008"
          }}>
            <div style={{ fontSize: "34px" }}>{item.icon}</div>
            <h3 style={{ margin: "12px 0 5px" }}>{item.name}</h3>
            <small style={{ color: "#718477" }}>{item.desc}</small>
          </Link>
        ))}
      </section>

      <footer style={{
        textAlign: "center",
        marginTop: "45px",
        color: "#829187",
        fontSize: "13px"
      }}>
        هۆشەنگ مارکێت © 2026
      </footer>
    </main>
  );
}
