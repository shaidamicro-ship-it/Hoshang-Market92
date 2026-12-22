url('/images.jpeg')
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
      padding: "22px",
      direction: "rtl",
      fontFamily: "Arial, sans-serif",
      color: "#173b2b"
    }}>
      <header style={{
        background: "#145a3a",
        color: "white",
        padding: "28px 20px",
        borderRadius: "20px",
        textAlign: "center"
      }}>
        <h1 style={{ margin: 0, fontSize: "28px" }}>
          هۆشەنگ مارکێت
        </h1>
        <p style={{ marginBottom: 0, color: "#d7eadf" }}>
          سیستەمی بەڕێوەبردنی مارکێت
        </p>
      </header>

      <h2 style={{ marginTop: "30px" }}>بەخێربێیت 🌿</h2>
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
