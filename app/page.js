"use client";

import { useState } from "react";

const sections = [
  { name: "کاڵاکان", icon: "🛒", desc: "بەڕێوەبردنی کاڵاکان" },
  { name: "دابینکەران", icon: "🏢", desc: "زانیاری کۆمپانیاکان" },
  { name: "تێبینی", icon: "📝", desc: "تێبینی و بیرخستنەوەکان" },
  { name: "ژمێریاری", icon: "🧮", desc: "پارە و حسابات" },
];

export default function Home() {
  const [active, setActive] = useState("");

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

      <h2 style={{ marginTop: "30px" }}>
        بەخێربێیت 🌿
      </h2>
      <p style={{ color: "#64776b" }}>
        بەشی دڵخوازت هەڵبژێرە
      </p>

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: "14px"
      }}>
        {sections.map((item) => (
          <button
            key={item.name}
            onClick={() => setActive(item.name)}
            style={{
              background: "white",
              border: active === item.name
                ? "2px solid #218653"
                : "1px solid #e1eae3",
              borderRadius: "18px",
              padding: "25px 10px",
              textAlign: "center",
              cursor: "pointer",
              color: "#173b2b",
              boxShadow: "0 3px 12px #00000008"
            }}
          >
            <div style={{ fontSize: "34px" }}>
              {item.icon}
            </div>
            <h3 style={{ margin: "12px 0 5px" }}>
              {item.name}
            </h3>
            <small style={{ color: "#718477" }}>
              {item.desc}
            </small>
          </button>
        ))}
      </section>

      {active && (
        <div style={{
          marginTop: "22px",
          padding: "18px",
          background: "#e1f1e6",
          borderRadius: "14px",
          textAlign: "center"
        }}>
          بەشی {active} هەڵبژێردرا.
          <p style={{ marginBottom: 0 }}>
            بەشی ناوەڕۆکەکە لە هەنگاوی داهاتوودا دروست دەکەین.
          </p>
        </div>
      )}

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
