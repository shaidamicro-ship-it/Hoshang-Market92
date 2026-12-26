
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
    color: "blue",
  },
  {
    name: "دابینکەران",
    icon: "🏢",
    desc: "زانیاری کۆمپانیاکان",
    href: "/suppliers",
    color: "purple",
  },
  {
    name: "تێبینی",
    icon: "📝",
    desc: "تێبینی و بیرخستنەوەکان",
    href: "/notes",
    color: "pink",
  },
  {
    name: "ژمێریاری",
    icon: "🧮",
    desc: "پارە و حسابات",
    href: "/accounting",
    color: "green",
  },
  {
    name: "ڕێکخستنەکان",
    icon: "⚙️",
    desc: "ڕێکخستنی ئەپ و فرۆشگا",
    href: "/settings",
    color: "gold",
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
      alert("چوونەدەرەوە سەرکەوتوو نەبوو. دووبارە هەوڵ بدەرەوە.");
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
  }

  if (checking) {
    return (
      <main className="loading">
        <div className="loader"></div>
        <p>تکایە چاوەڕێ بکە...</p>
      </main>
    );
  }

  return (
    <main className="dashboard" dir="rtl">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🛒</div>
          <h2>هۆشەنگ مارکێت</h2>
          <span>HOSHANG MARKET</span>
        </div>

        <div className="menu-title">بەشی سەرەکی</div>

        <Link href="/" className="menu-item active">
          <span>▦</span> داشبۆڕد
        </Link>

        {sections.map((item) => (
          <Link key={item.name} href={item.href} className="menu-item">
            <span>{item.icon}</span>
            {item.name}
          </Link>
        ))}

        <div className="sidebar-bottom">
          <div className="gold-line"></div>
          <p>بەخێربێیت بۆ هۆشەنگ مارکێت</p>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="logout-side"
          >
            🚪 {loggingOut ? "چاوەڕێ بکە..." : "چوونەدەرەوە"}
          </button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div>
            <span className="top-label">بەڕێوەبردنی فرۆشگا</span>
            <h2>داشبۆڕدی هۆشەنگ مارکێت</h2>
          </div>
          <div className="top-badge">
            <span className="online-dot"></span>
            سیستەم چالاکە
          </div>
        </header>

        <section className="hero">
          <div className="hero-content">
            <span className="hero-small">بەخێربێیت 👋</span>
            <h1>هۆشەنگ مارکێت</h1>
            <p>هەموو بەشەکانی فرۆشگاکەت لە شوێنێکی یەکگرتوودا</p>
            <Link href="/products" className="hero-button">
              بینینی کاڵاکان <span>←</span>
            </Link>
          </div>
          <div className="hero-symbol">🛒</div>
          <div className="hero-decoration"></div>
        </section>

        <div className="section-heading">
          <div>
            <span className="eyebrow">CONTROL CENTER</span>
            <h2>بەشەکانی فرۆشگا</h2>
          </div>
          <span className="heading-star">✦</span>
        </div>

        <section className="cards">
          {sections.map((item, index) => (
            <Link
              key={item.name}
              href={item.href}
              className={`dashboard-card ${item.color}`}
            >
              <div className="card-top">
                <div className="card-icon">{item.icon}</div>
                <span className="card-number">
                  0{index + 1}
                </span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.desc}</p>
              <div className="card-bottom">
                <span>کردنەوەی بەش</span>
                <span className="arrow">←</span>
              </div>
            </Link>
          ))}
        </section>

        <section className="quick-panel">
          <div className="quick-heading">
            <span>⚡</span>
            <h2>دەستگەیشتنی خێرا</h2>
          </div>

          <div className="quick-links">
            <Link href="/products">🛒 کاڵاکان</Link>
            <Link href="/suppliers">🏢 دابینکەران</Link>
            <Link href="/accounting">🧮 ژمێریاری</Link>
            <Link href="/notes">📝 تێبینی</Link>
          </div>
        </section>

        <footer className="footer">
          <span>هۆشەنگ مارکێت © 2026</span>
          <span>دروستکراوە بۆ بەڕێوەبردنی ئاسانتر</span>
        </footer>
      </section>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Arial, sans-serif;
        }

        .dashboard {
          min-height: 100vh;
          display: flex;
          background: #10100f;
          color: #f7f4eb;
          direction: rtl;
        }

        .sidebar {
          width: 250px;
          min-height: 100vh;
          padding: 25px 16px;
          background: linear-gradient(180deg, #080808, #17130b);
          border-left: 1px solid #80601c;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
        }

        .brand {
          text-align: center;
          padding: 10px 5px 30px;
        }

        .brand-icon {
          width: 78px;
          height: 78px;
          margin: auto;
          display: grid;
          place-items: center;
          border: 2px solid #d5a82e;
          border-radius: 50%;
          font-size: 39px;
          color: #e8bd48;
          box-shadow: 0 0 22px #d5a82e25;
        }

        .brand h2 {
          color: #f2c54b;
          margin: 14px 0 5px;
          font-size: 21px;
        }

        .brand span {
          color: #aa955c;
          font-size: 11px;
          letter-spacing: 2px;
        }

        .menu-title {
          color: #8e805c;
          font-size: 12px;
          margin: 12px 12px;
        }

        .menu-item {
          text-decoration: none;
          color: #d8d3c7;
          padding: 14px 13px;
          border-radius: 12px;
          margin-bottom: 7px;
          display: flex;
          align-items: center;
          gap: 13px;
          font-size: 15px;
          transition: 0.2s;
        }

        .menu-item span {
          width: 25px;
          text-align: center;
          font-size: 21px;
        }

        .menu-item:hover,
        .menu-item.active {
          background: linear-gradient(100deg, #72500d, #d5a82e);
          color: #100e08;
          font-weight: bold;
        }

        .sidebar-bottom {
          margin-top: auto;
          padding-top: 25px;
        }

        .gold-line {
          height: 1px;
          background: linear-gradient(90deg, transparent, #d5a82e, transparent);
        }

        .sidebar-bottom p {
          color: #d8b74d;
          font-size: 13px;
          text-align: center;
          line-height: 1.8;
        }

        .logout-side {
          width: 100%;
          background: #291919;
          color: #f1b5a8;
          border: 1px solid #6e3025;
          padding: 12px;
          border-radius: 10px;
          font-size: 14px;
          cursor: pointer;
        }

        .main-area {
          flex: 1;
          min-width: 0;
          padding: 25px;
          max-width: 1600px;
          margin: auto;
        }

        .topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 24px;
        }

        .top-label {
          color: #b79a50;
          font-size: 12px;
        }

        .topbar h2 {
          font-size: 21px;
          margin: 6px 0 0;
        }

        .top-badge {
          border: 1px solid #55451f;
          color: #e5d39b;
          background: #201b10;
          padding: 10px 14px;
          border-radius: 30px;
          font-size: 12px;
          white-space: nowrap;
        }

        .online-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #39c879;
          margin-left: 7px;
        }

        .hero {
          position: relative;
          overflow: hidden;
          min-height: 230px;
          padding: 35px;
          border: 1px solid #b58a26;
          border-radius: 22px;
          background:
            radial-gradient(ellipse at 85% 20%, #73521b55, transparent 40%),
            linear-gradient(110deg, #090909, #29200f 65%, #100e09);
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: 0 12px 35px #00000055;
        }

        .hero-content {
          position: relative;
          z-index: 2;
        }

        .hero-small {
          color: #d7b653;
          font-size: 14px;
        }

        .hero h1 {
          color: #f3c84e;
          font-size: clamp(28px, 4vw, 43px);
          margin: 12px 0;
        }

        .hero p {
          color: #ded8c8;
          font-size: 15px;
          line-height: 1.8;
        }

        .hero-button {
          display: inline-flex;
          align-items: center;
          gap: 15px;
          margin-top: 12px;
          padding: 12px 19px;
          border-radius: 10px;
          background: linear-gradient(100deg, #8b6416, #f1c64a);
          color: #151006;
          text-decoration: none;
          font-weight: bold;
          font-size: 14px;
        }

        .hero-symbol {
          position: relative;
          z-index: 1;
          font-size: clamp(75px, 12vw, 130px);
          filter: drop-shadow(0 8px 18px #e0a51e55);
        }

        .hero-decoration {
          position: absolute;
          width: 260px;
          height: 260px;
          border: 1px solid #d8ad3930;
          border-radius: 50%;
          left: -80px;
          bottom: -170px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 34px 0 18px;
        }

        .eyebrow {
          color: #ad914b;
          font-size: 10px;
          letter-spacing: 2px;
        }

        .section-heading h2 {
          margin: 7px 0 0;
          font-size: 21px;
        }

        .heading-star {
          color: #e9bd45;
          font-size: 30px;
        }

        .cards {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .dashboard-card {
          min-width: 0;
          text-decoration: none;
          color: white;
          padding: 20px;
          border-radius: 17px;
          border: 1px solid #ffffff20;
          background: linear-gradient(145deg, #242424, #151515);
          box-shadow: 0 8px 22px #00000035;
          transition: transform 0.2s, border-color 0.2s;
        }

        .dashboard-card:hover {
          transform: translateY(-4px);
          border-color: #d8ad39;
        }

        .card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .card-icon {
          width: 54px;
          height: 54px;
          display: grid;
          place-items: center;
          border-radius: 15px;
          font-size: 28px;
          background: #ffffff12;
        }

        .card-number {
          color: #81765b;
          font-size: 12px;
        }

        .dashboard-card h3 {
          margin: 20px 0 7px;
          font-size: 19px;
        }

        .dashboard-card p {
          color: #aaa397;
          font-size: 13px;
          margin: 0;
        }

        .card-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 23px;
          padding-top: 13px;
          border-top: 1px solid #ffffff14;
          color: #d9bd70;
          font-size: 12px;
        }

        .arrow {
          font-size: 19px;
        }

        .blue .card-icon {
          background: #123f77;
        }

        .purple .card-icon {
          background: #482879;
        }

        .pink .card-icon {
          background: #70203e;
        }

        .green .card-icon {
          background: #155536;
        }

        .gold .card-icon {
          background: #765518;
        }

        .quick-panel {
          margin-top: 25px;
          padding: 22px;
          border-radius: 18px;
          border: 1px solid #66501e;
          background: linear-gradient(120deg, #1c1912, #151515);
        }

        .quick-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 18px;
        }

        .quick-heading span {
          color: #e8b938;
          font-size: 23px;
        }

        .quick-heading h2 {
          font-size: 17px;
          margin: 0;
        }

        .quick-links {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }

        .quick-links a {
          text-align: center;
          text-decoration: none;
          color: #f4d783;
          background: #302719;
          border: 1px solid #604b22;
          border-radius: 11px;
          padding: 14px 8px;
          font-size: 13px;
          transition: 0.2s;
        }

        .quick-links a:hover {
          background: #735317;
          color: white;
        }

        .footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          color: #827a69;
          font-size: 11px;
          padding: 25px 5px 5px;
        }

        .loading {
          min-height: 100vh;
          background: #10100f;
          color: #eac34c;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 15px;
          direction: rtl;
        }

        .loader {
          width: 35px;
          height: 35px;
          border: 3px solid #55451f;
          border-top-color: #eac34c;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (min-width: 1200px) {
          .cards {
            grid-template-columns: repeat(5, minmax(0, 1fr));
          }
        }

        @media (max-width: 900px) {
          .sidebar {
            width: 205px;
          }

          .main-area {
            padding: 18px;
          }

          .cards {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .quick-links {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .dashboard {
            display: block;
          }

          .sidebar {
            width: 100%;
            min-height: auto;
            padding: 12px;
            border-left: none;
            border-bottom: 1px solid #80601c;
          }

          .brand {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            padding: 5px;
          }

          .brand-icon {
            width: 43px;
            height: 43px;
            font-size: 23px;
            margin: 0;
          }

          .brand h2 {
            font-size: 16px;
            margin: 0;
          }

          .brand span {
            display: none;
          }

          .menu-title,
          .sidebar-bottom {
            display: none;
          }

          .sidebar > a.menu-item {
            display: inline-flex;
            width: auto;
            padding: 9px 10px;
            margin: 5px 2px 0;
            font-size: 12px;
            gap: 5px;
          }

          .menu-item span {
            font-size: 16px;
            width: auto;
          }

          .main-area {
            padding: 15px;
          }

          .topbar h2 {
            font-size: 17px;
          }

          .top-badge {
            font-size: 10px;
            padding: 8px;
          }

          .hero {
            min-height: 190px;
            padding: 22px 17px;
          }

          .hero-symbol {
            font-size: 65px;
          }

          .hero h1 {
            font-size: 27px;
          }

          .hero p {
            font-size: 12px;
          }

          .cards {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .dashboard-card {
            padding: 14px;
          }

          .card-icon {
            width: 43px;
            height: 43px;
            font-size: 23px;
          }

          .dashboard-card h3 {
            font-size: 16px;
            margin-top: 15px;
          }

          .dashboard-card p {
            font-size: 11px;
          }

          .card-bottom {
            font-size: 10px;
          }

          .quick-panel {
            padding: 15px;
          }

          .quick-links a {
            font-size: 12px;
          }

          .footer {
            justify-content: center;
            text-align: center;
          }
        }
      `}</style>
    </main>
  );
}
