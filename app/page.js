
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

const sections = [
  { name: "کاڵاکان", icon: "🛒", desc: "بەڕێوەبردنی کاڵاکان", href: "/products" },
  { name: "دابینکەران", icon: "🏢", desc: "زانیاری کۆمپانیاکان", href: "/suppliers" },
  { name: "تێبینی", icon: "📝", desc: "تێبینی و بیرخستنەوەکان", href: "/notes" },
  { name: "ژمێریاری", icon: "🧮", desc: "پارە و حسابات", href: "/accounting" },
  { name: "ئەرشیف", icon: "🗂️", desc: "پاراستنی بەڵگەنامە و فایلەکان", href: "/archive" },
  { name: "ڕێکخستنەکان", icon: "⚙️", desc: "ڕێکخستنی ئەپ و فرۆشگا", href: "/settings" },
];

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkLogin() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/login");
      } else {
        setChecking(false);
      }
    }

    checkLogin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        router.replace("/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("چوونەدەرەوە سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە.");
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
  }

  if (checking) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        direction: "rtl"
      }}>
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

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
        background: "#080808",
        border: "2px solid #d4a72c",
        borderRadius: "22px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "10px",
        overflow: "hidden"
      }}>
        <img
          src="/file_0000000009ac8210a6fc0b4a17b9c583.png"
          alt="هۆشەنگ مارکێت"
          style={{
            width: "100%",
            height: "auto",
            objectFit: "contain",
            borderRadius: "16px"
          }}
        />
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

      <button
        onClick={handleLogout}
        disabled={loggingOut}
        style={{
          width: "100%",
          marginTop: "28px",
          padding: "15px",
          border: "none",
          borderRadius: "14px",
          background: "#a83232",
          color: "white",
          fontSize: "16px",
          fontWeight: "bold",
          cursor: loggingOut ? "wait" : "pointer",
          opacity: loggingOut ? 0.7 : 1
        }}
      >
        {loggingOut ? "چاوەڕێ بکە..." : "🚪 چوونەدەرەوە"}
      </button>

      <footer style={{
        textAlign: "center",
        marginTop: "35px",
        color: "#829187",
        fontSize: "13px"
      }}>
        هۆشەنگ مارکێت © 2026
      </footer>
    </main>
  );
}
