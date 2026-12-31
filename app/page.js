
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

const sections = [
  {
    name: "کاڵاکان",
    icon: "🛒",
    desc: "بەڕێوەبردنی کاڵاکان",
    href: "/products",
  },
  {
    name: "دابینکەران",
    icon: "🏢",
    desc: "زانیاری کۆمپانیاکان",
    href: "/suppliers",
  },
  {
    name: "تێبینی",
    icon: "📝",
    desc: "تێبینی و بیرخستنەوەکان",
    href: "/notes",
  },
  {
    name: "ژمێریاری",
    icon: "🧮",
    desc: "پارە و حسابات",
    href: "/accounting",
  },
  {
    name: "ئەرشیف",
    icon: "🗂️",
    desc: "پاراستنی بەڵگەنامە و فایلەکان",
    href: "/archive",
  },
  {
    name: "ڕێکخستنەکان",
    icon: "⚙️",
    desc: "ڕێکخستنی ئەپ و فرۆشگا",
    href: "/settings",
  },
];

export default function Home() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("hoshang-theme") || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []);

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

  const dark = theme === "dark";

  const colors = {
    background: dark ? "#121816" : "#f3f7f4",
    surface: dark ? "#1c2722" : "#ffffff",
    surfaceTop: dark ? "#26332c" : "#edf3ef",
    text: dark ? "#e5eee8" : "#173b2b",
    muted: dark ? "#a6b5aa" : "#64756b",
    gold: "#c9a33a",
    goldText: dark ? "#e5bd52" : "#9a741c",
    border: dark ? "#526044" : "#d6c28a",
    logoutBg: dark ? "#351714" : "#fff0ed",
    logoutText: dark ? "#ffd6d2" : "#a83229",
  };

  if (checking) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: colors.background,
          color: colors.goldText,
          fontFamily: "Arial, sans-serif",
        }}
      >
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        background: colors.background,
        padding: "18px",
        fontFamily: "Arial, sans-serif",
        color: colors.text,
        transition: "background 0.25s ease, color 0.25s ease",
      }}
    >
      <header
        style={{
          background: dark
            ? "linear-gradient(145deg, #080808, #26332c)"
            : "linear-gradient(145deg, #ffffff, #e7eee8)",
          border: `2px solid ${colors.gold}`,
          borderRadius: "24px",
          padding: "35px 15px",
          textAlign: "center",
          boxShadow: dark
            ? "0 8px 25px #00000070"
            : "0 8px 25px #173b2b18",
        }}
      >
        <div style={{ fontSize: "55px", marginBottom: "12px" }}>
          🛒
        </div>

        <h1
          style={{
            color: colors.goldText,
            fontSize: "30px",
            margin: "8px 0",
          }}
        >
          هۆشەنگ مارکێت
        </h1>

        <div
          style={{
            width: "90px",
            height: "2px",
            background: colors.gold,
            margin: "15px auto",
          }}
        />

        <p
          style={{
            color: colors.muted,
            fontSize: "15px",
            margin: 0,
          }}
        >
          سیستەمی بەڕێوەبردنی مارکێت
        </p>
      </header>

      <section style={{ marginTop: "28px" }}>
        <h2
          style={{
            color: colors.goldText,
            fontSize: "23px",
          }}
        >
          بەخێربێیت 🌿
        </h2>

        <p style={{ color: colors.muted, marginBottom: "20px" }}>
          بەشی دڵخوازت هەڵبژێرە
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "14px",
          }}
        >
          {sections.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              style={{
                minHeight: "155px",
                background: dark
                  ? "linear-gradient(145deg, #26332c, #1c2722)"
                  : "linear-gradient(145deg, #ffffff, #edf3ef)",
                border: `1px solid ${colors.border}`,
                borderRadius: "19px",
                padding: "20px 8px",
                textAlign: "center",
                textDecoration: "none",
                color: colors.text,
                boxShadow: dark
                  ? "0 5px 15px #00000040"
                  : "0 5px 15px #173b2b12",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 0.25s ease",
              }}
            >
              <div style={{ fontSize: "39px" }}>
                {item.icon}
              </div>

              <h3
                style={{
                  color: colors.goldText,
                  fontSize: "19px",
                  margin: "13px 0 8px",
                }}
              >
                {item.name}
              </h3>

              <small
                style={{
                  color: colors.muted,
                  fontSize: "12px",
                }}
              >
                {item.desc}
              </small>
            </Link>
          ))}
        </div>
      </section>

      <button
        onClick={handleLogout}
        disabled={loggingOut}
        style={{
          width: "100%",
          marginTop: "28px",
          padding: "16px",
          border: `1px solid ${colors.logoutText}`,
          borderRadius: "14px",
          background: colors.logoutBg,
          color: colors.logoutText,
          fontSize: "16px",
          fontWeight: "bold",
          cursor: "pointer",
          opacity: loggingOut ? 0.6 : 1,
        }}
      >
        {loggingOut ? "چاوەڕێ بکە..." : "🚪 چوونەدەرەوە"}
      </button>

      <footer
        style={{
          textAlign: "center",
          marginTop: "35px",
          paddingBottom: "15px",
          color: colors.goldText,
          fontSize: "13px",
        }}
      >
        هۆشەنگ مارکێت © 2026
      </footer>
    </main>
  );
}
