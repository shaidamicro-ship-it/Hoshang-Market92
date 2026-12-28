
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
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#080808",
          color: "#e5bd52",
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
        background: "#101010",
        padding: "18px",
        fontFamily: "Arial, sans-serif",
        color: "#f5f0df",
      }}
    >
      <header
        style={{
          background: "linear-gradient(145deg, #080808, #1b1b1b)",
          border: "2px solid #c9a33a",
          borderRadius: "24px",
          padding: "35px 15px",
          textAlign: "center",
          boxShadow: "0 8px 25px #00000070",
        }}
      >
        <div
          style={{
            fontSize: "55px",
            marginBottom: "12px",
          }}
        >
          🛒
        </div>

        <h1
          style={{
            color: "#e5bd52",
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
            background: "#c9a33a",
            margin: "15px auto",
          }}
        />

        <p
          style={{
            color: "#d0c6a8",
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
            color: "#e5bd52",
            fontSize: "23px",
          }}
        >
          بەخێربێیت 🌿
        </h2>

        <p style={{ color: "#aaa", marginBottom: "20px" }}>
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
                background: "linear-gradient(145deg, #202020, #151515)",
                border: "1px solid #9e7c2b",
                borderRadius: "19px",
                padding: "20px 8px",
                textAlign: "center",
                textDecoration: "none",
                color: "#f5f0df",
                boxShadow: "0 5px 15px #00000050",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ fontSize: "39px" }}>
                {item.icon}
              </div>

              <h3
                style={{
                  color: "#e5bd52",
                  fontSize: "19px",
                  margin: "13px 0 8px",
                }}
              >
                {item.name}
              </h3>

              <small
                style={{
                  color: "#b9b3a2",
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
          border: "1px solid #a83a32",
          borderRadius: "14px",
          background: "#351714",
          color: "#ffd6d2",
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
          color: "#a58b4a",
          fontSize: "13px",
        }}
      >
        هۆشەنگ مارکێت © 2026
      </footer>
    </main>
  );
}
