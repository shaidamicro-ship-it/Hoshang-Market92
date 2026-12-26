
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function SettingsPage() {
  const [theme, setTheme] = useState("light");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("hoshang-theme") || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
    setLoading(false);
  }, []);

  function changeTheme(value) {
    setTheme(value);
    localStorage.setItem("hoshang-theme", value);
    document.documentElement.classList.toggle("dark", value === "dark");
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert("چوونەدەرەوە سەرکەوتوو نەبوو.");
      return;
    }
    window.location.href = "/login";
  }

  const card = {
    background: theme === "dark" ? "#202b26" : "#ffffff",
    border: theme === "dark" ? "1px solid #35483d" : "1px solid #e1eae3",
    borderRadius: "16px",
    padding: "18px",
    marginBottom: "14px",
    color: theme === "dark" ? "#e5eee8" : "#173b2b",
  };

  const button = {
    padding: "12px 16px",
    borderRadius: "12px",
    border: "1px solid #d4a72c",
    cursor: "pointer",
    fontWeight: "bold",
  };

  if (loading) return <main style={{ padding: 25 }}>چاوەڕێ بکە...</main>;

  return (
    <main style={{
      minHeight: "100vh",
      background: theme === "dark" ? "#121816" : "#f3f7f4",
      color: theme === "dark" ? "#e5eee8" : "#173b2b",
      padding: "20px",
      direction: "rtl",
      fontFamily: "Arial, sans-serif",
    }}>
      <Link href="/" style={{ color: "#b58b20", textDecoration: "none" }}>
        ← گەڕانەوە بۆ سەرەتا
      </Link>

      <h1 style={{ marginTop: 25 }}>⚙️ ڕێکخستنەکانی هۆشەنگ مارکێت</h1>
      <p style={{ opacity: 0.75 }}>بەڕێوەبردنی ڕێکخستنە گشتییەکان</p>

      <section style={card}>
        <h3>🎨 ڕووکاری ئەپ</h3>
        <p>دۆخی ڕووناکی یان شەو هەڵبژێرە</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            style={{ ...button, background: theme === "light" ? "#d4a72c" : "#eee", color: "#173b2b" }}
            onClick={() => changeTheme("light")}
          >
            ☀️ ڕووناک
          </button>
          <button
            style={{ ...button, background: theme === "dark" ? "#d4a72c" : "#eee", color: "#173b2b" }}
            onClick={() => changeTheme("dark")}
          >
            🌙 شەو
          </button>
        </div>
      </section>

      <section style={card}>
        <h3>🌐 زمان</h3>
        <p>زمانی ئێستای ئەپ: کوردی سۆرانی</p>
        <p style={{ opacity: 0.7 }}>زمانی عەرەبی و ئینگلیزی لە قۆناغی داهاتوودا زیاد دەکرێن.</p>
      </section>

      <section style={card}>
        <h3>🔐 ئاسایش و هەژمار</h3>
        <p>چوونەدەرەوە لە هەژماری بەکارهێنەر</p>
        <button
          onClick={logout}
          style={{ ...button, background: "#a83232", color: "white", border: "none" }}
        >
          🚪 چوونەدەرەوە
        </button>
      </section>

      <section style={card}>
        <h3>🏪 زانیاری فرۆشگا</h3>
        <p>ناوی فرۆشگا: هۆشەنگ مارکێت</p>
        <p>دراو: دیناری عێراقی (IQD)</p>
      </section>

      <section style={card}>
        <h3>🔔 ئاگادارکردنەوەکان</h3>
        <p>بەشی تێبینی و بیرخستنەوەکان بۆ ئاگادارکردنەوە بەکاربهێنە.</p>
        <Link href="/notes" style={{ color: "#d4a72c" }}>
          چوون بۆ تێبینیەکان ←
        </Link>
      </section>

      <section style={card}>
        <h3>💾 پاراستنی داتا</h3>
        <p>داتاکانت لە Supabase هەڵدەگیرێن. پێش زیادکردنی سیستەمی Backup، پێویستە ڕێکاری پاراستنی داتا تەواو بکرێت.</p>
      </section>

      <section style={card}>
        <h3>ℹ️ دەربارەی ئەپ</h3>
        <p>هۆشەنگ مارکێت © 2026</p>
        <p>سیستەمی بەڕێوەبردنی فرۆشگا</p>
      </section>
    </main>
  );
}
