
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

const categories = [
  "بازاڕ",
  "مامۆستا یاسین",
  "ڕەفیق",
  "سەیداوە",
  "چپس",
  "پاککەرەوە",
  "بنەسڵاوە",
  "موحسین لەعابە",
  "موستەفا کێک",
];

const gold = "#d6ad55";

const palettes = {
  light: {
    bg: "#f3f7f4",
    text: "#173b2b",
    surface: "#ffffff",
    surface2: "#edf3ef",
    border: "#dce7df",
    muted: "#64756b",
    heading: "#173b2b",
    input: "#ffffff",
    inputText: "#173b2b",
    goldBg: "#fff7df",
    goldBorder: "#d6ad55",
    numberBg: "#fff3d2",
    editBg: "#e8efff",
    editText: "#294b91",
    deleteBg: "#fff0f0",
    deleteText: "#a83232",
    errorBg: "#fff0f0",
    errorBorder: "#e7aaaa",
    errorText: "#a83232",
    header: "linear-gradient(135deg, #fff8e7, #ffffff 70%)",
    shadow: "0 8px 25px #173b2b12",
  },
  dark: {
    bg: "#121816",
    text: "#e5eee8",
    surface: "#1c2722",
    surface2: "#26332c",
    border: "#39483f",
    muted: "#a6b5aa",
    heading: "#f2dfb3",
    input: "#202c26",
    inputText: "#ffffff",
    goldBg: "#2b2417",
    goldBorder: "#66502b",
    numberBg: "#302719",
    editBg: "#263044",
    editText: "#c4d6ff",
    deleteBg: "#351d1d",
    deleteText: "#ffb5b5",
    errorBg: "#351919",
    errorBorder: "#783333",
    errorText: "#ffb5b5",
    header: "linear-gradient(135deg, #211b11, #111111 70%)",
    shadow: "0 12px 35px #00000040",
  },
};

export default function Products() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [theme, setTheme] = useState("light");
  const [section, setSection] = useState("");
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    function syncTheme() {
      const saved = localStorage.getItem("hoshang-theme") || "light";
      setTheme(saved);
      document.documentElement.classList.toggle("dark", saved === "dark");
    }

    syncTheme();

    window.addEventListener("storage", syncTheme);

    return () => window.removeEventListener("storage", syncTheme);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/login");
      } else {
        setAuthChecking(false);
      }
    }

    checkAuth();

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

  async function loadProducts(category) {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, created_at")
      .eq("store_id", STORE_ID)
      .eq("category", category)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("هەڵە لە وەرگرتنی کاڵاکان: " + error.message);
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (section && !authChecking) {
      loadProducts(section);
    }
  }, [section, authChecking]);

  async function addProduct() {
    if (!newProduct.trim() || !section || loading) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase.from("products").insert({
      store_id: STORE_ID,
      name: newProduct.trim(),
      category: section,
    });

    if (error) {
      setMessage("هەڵە لە زیادکردن: " + error.message);
      setLoading(false);
    } else {
      setNewProduct("");
      await loadProducts(section);
    }
  }

  async function deleteProduct(id) {
    if (!confirm("دڵنیایت لە سڕینەوەی ئەم کاڵایە؟")) return;

    setLoading(true);

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە لە سڕینەوە: " + error.message);
    } else {
      await loadProducts(section);
    }

    setLoading(false);
  }

  async function editProduct(item) {
    const name = prompt("ناوی نوێی کاڵا:", item.name);

    if (!name || !name.trim()) return;

    setLoading(true);

    const { error } = await supabase
      .from("products")
      .update({ name: name.trim() })
      .eq("id", item.id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە لە دەستکاریکردن: " + error.message);
    } else {
      await loadProducts(section);
    }

    setLoading(false);
  }

  const c = palettes[theme];

  const styles = {
    main: {
      minHeight: "100vh",
      background: c.bg,
      color: c.text,
      direction: "rtl",
      padding: "18px 14px 30px",
      fontFamily: "Arial, sans-serif",
      transition: "background .2s, color .2s",
    },
    container: {
      maxWidth: "950px",
      margin: "0 auto",
    },
    loading: {
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      background: c.bg,
      color: gold,
      direction: "rtl",
    },
    header: {
      background: c.header,
      border: `1px solid ${c.goldBorder}`,
      borderRadius: "22px",
      padding: "25px 20px 16px",
      marginBottom: "28px",
      boxShadow: c.shadow,
    },
    headerTop: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "12px",
    },
    brand: {
      color: gold,
      fontSize: "12px",
      letterSpacing: "3px",
      fontWeight: "bold",
      direction: "ltr",
      textAlign: "right",
    },
    headerTitle: {
      fontSize: "25px",
      margin: "12px 0 5px",
      color: c.heading,
    },
    headerText: {
      color: c.muted,
      fontSize: "13px",
      margin: 0,
    },
    logo: {
      width: "65px",
      height: "65px",
      borderRadius: "19px",
      background: c.goldBg,
      border: `1px solid ${c.goldBorder}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "32px",
      flexShrink: 0,
    },
    goldLine: {
      height: "1px",
      background: "linear-gradient(90deg, transparent, #d6ad55, transparent)",
      margin: "20px 0 12px",
    },
    headerBottom: {
      display: "flex",
      justifyContent: "space-between",
      gap: "8px",
      color: c.muted,
      fontSize: "11px",
      flexWrap: "wrap",
    },
    sectionHeading: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      margin: "25px 2px 18px",
      gap: "10px",
    },
    title: {
      color: c.heading,
      fontSize: "23px",
      margin: "5px 0",
    },
    subtitle: {
      color: c.muted,
      fontSize: "13px",
      margin: "6px 0",
    },
    countBadge: {
      color: theme === "dark" ? "#e4c77f" : "#765719",
      background: c.goldBg,
      border: `1px solid ${c.goldBorder}`,
      borderRadius: "20px",
      padding: "8px 12px",
      fontSize: "12px",
      whiteSpace: "nowrap",
    },
    categoryGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: "12px",
    },
    categoryCard: {
      minHeight: "125px",
      position: "relative",
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: "17px",
      padding: "17px 12px",
      color: c.text,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      fontSize: "15px",
    },
    categoryIcon: {
      fontSize: "29px",
    },
    categoryArrow: {
      position: "absolute",
      left: "12px",
      bottom: "10px",
      color: gold,
      fontSize: "17px",
    },
    backButton: {
      background: c.goldBg,
      color: theme === "dark" ? "#e5c67e" : "#765719",
      border: `1px solid ${c.goldBorder}`,
      padding: "11px 16px",
      borderRadius: "11px",
      fontSize: "13px",
      marginBottom: "14px",
      cursor: "pointer",
    },
    smallGold: {
      color: gold,
      fontSize: "12px",
      margin: 0,
    },
    categoryLargeIcon: {
      width: "58px",
      height: "58px",
      borderRadius: "17px",
      background: c.goldBg,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "29px",
      border: `1px solid ${c.goldBorder}`,
    },
    panel: {
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: "17px",
      padding: "18px",
      marginBottom: "16px",
    },
    panelTitle: {
      color: c.heading,
      fontSize: "16px",
      margin: "0 0 15px",
    },
    input: {
      width: "100%",
      padding: "14px",
      background: c.input,
      color: c.inputText,
      border: `1px solid ${c.border}`,
      borderRadius: "10px",
      fontSize: "15px",
      textAlign: "right",
    },
    addButton: {
      width: "100%",
      padding: "14px",
      marginTop: "11px",
      background: "linear-gradient(135deg, #d9b45f, #a77b2d)",
      color: "#17120a",
      border: "none",
      borderRadius: "10px",
      fontSize: "15px",
      fontWeight: "bold",
    },
    searchBox: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: "12px",
      padding: "0 13px",
      margin: "18px 0",
    },
    searchInput: {
      width: "100%",
      padding: "14px 0",
      background: "transparent",
      color: c.inputText,
      border: "none",
      fontSize: "14px",
      textAlign: "right",
      outline: "none",
    },
    errorBox: {
      background: c.errorBg,
      border: `1px solid ${c.errorBorder}`,
      color: c.errorText,
      padding: "13px",
      borderRadius: "10px",
      marginBottom: "14px",
      fontSize: "13px",
      overflowWrap: "anywhere",
    },
    listHeading: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      margin: "20px 2px 13px",
    },
    emptyText: {
      textAlign: "center",
      color: gold,
      padding: "15px",
    },
    emptyBox: {
      background: c.surface,
      border: `1px dashed ${c.goldBorder}`,
      borderRadius: "16px",
      textAlign: "center",
      padding: "30px 15px",
      marginTop: "12px",
    },
    productList: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
    },
    productCard: {
      background: c.surface,
      border: `1px solid ${c.border}`,
      borderRadius: "13px",
      padding: "13px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap",
    },
    productInfo: {
      display: "flex",
      alignItems: "center",
      gap: "11px",
      minWidth: 0,
    },
    productNumber: {
      width: "34px",
      height: "34px",
      borderRadius: "10px",
      background: c.numberBg,
      color: gold,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      fontWeight: "bold",
      flexShrink: 0,
    },
    productName: {
      color: c.text,
      fontSize: "14px",
      overflowWrap: "anywhere",
    },
    productCategory: {
      color: c.muted,
      fontSize: "11px",
      marginTop: "5px",
    },
    actions: {
      display: "flex",
      gap: "6px",
      flexWrap: "wrap",
    },
    editButton: {
      background: c.editBg,
      color: c.editText,
      border: "1px solid #7188b5",
      borderRadius: "8px",
      padding: "8px 9px",
      fontSize: "11px",
      display: "flex",
      alignItems: "center",
      gap: "4px",
    },
    deleteButton: {
      background: c.deleteBg,
      color: c.deleteText,
      border: "1px solid #a75c5c",
      borderRadius: "8px",
      padding: "8px 9px",
      fontSize: "11px",
      display: "flex",
      alignItems: "center",
      gap: "4px",
    },
    footer: {
      textAlign: "center",
      color: c.muted,
      fontSize: "12px",
      marginTop: "40px",
      paddingBottom: "15px",
    },
  };

  if (authChecking) {
    return (
      <main style={styles.loading}>
        <p>تکایە چاوەڕێ بکە...</p>
      </main>
    );
  }

  const filteredProducts = products.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main style={styles.main}>
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Arial, sans-serif;
        }

        button,
        input {
          font-family: inherit;
        }

        button {
          cursor: pointer;
          transition: 0.2s;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .product-card:hover {
          border-color: #d6ad55 !important;
          transform: translateY(-2px);
        }

        .category-card:hover {
          border-color: #d6ad55 !important;
        }

        input:focus {
          outline: 1px solid #d6ad55;
          border-color: #d6ad55 !important;
        }
      `}</style>

      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.headerTop}>
            <div>
              <div style={styles.brand}>HOSHANG MARKET</div>
              <h1 style={styles.headerTitle}>بەڕێوەبردنی کاڵاکان</h1>
              <p style={styles.headerText}>
                هەموو کاڵاکانت لە یەک شوێن بەڕێوەببە
              </p>
            </div>
            <div style={styles.logo}>🛒</div>
          </div>

          <div style={styles.goldLine}></div>

          <div style={styles.headerBottom}>
            <span>🟡 هۆشەنگ مارکێت</span>
            <span>سیستەمی بەڕێوەبردنی کاڵا</span>
          </div>
        </header>

        {!section ? (
          <>
            <div style={styles.sectionHeading}>
              <div>
                <h2 style={styles.title}>پۆلەکانی کاڵا</h2>
                <p style={styles.subtitle}>
                  پۆلێک هەڵبژێرە بۆ بینینی کاڵاکان
                </p>
              </div>
              <div style={styles.countBadge}>
                {categories.length} پۆل
              </div>
            </div>

            <div style={styles.categoryGrid}>
              {categories.map((category, index) => (
                <button
                  key={category}
                  className="category-card"
                  onClick={() => {
                    setSection(category);
                    setProducts([]);
                    setSearch("");
                    setMessage("");
                  }}
                  style={styles.categoryCard}
                >
                  <div style={styles.categoryIcon}>
                    {["🛍️", "📦", "🥫", "🍎", "🍟", "🧴", "🧂", "🧸", "🍰"][index]}
                  </div>
                  <strong>{category}</strong>
                  <span style={styles.categoryArrow}>←</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => {
                setSection("");
                setProducts([]);
                setSearch("");
                setMessage("");
              }}
              style={styles.backButton}
            >
              ← گەڕانەوە بۆ پۆلەکان
            </button>

            <div style={styles.sectionHeading}>
              <div>
                <p style={styles.smallGold}>پۆلی هەڵبژێردراو</p>
                <h2 style={styles.title}>{section}</h2>
                <p style={styles.subtitle}>
                  کاڵاکانی ئەم پۆلە بەڕێوەببە
                </p>
              </div>
              <div style={styles.categoryLargeIcon}>📦</div>
            </div>

            <div style={styles.panel}>
              <h3 style={styles.panelTitle}>+ زیادکردنی کاڵای نوێ</h3>

              <input
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addProduct();
                }}
                placeholder="ناوی کاڵا بنووسە..."
                style={styles.input}
              />

              <button
                onClick={addProduct}
                disabled={loading || !newProduct.trim()}
                style={styles.addButton}
              >
                {loading ? "تکایە چاوەڕێ بکە..." : "+ زیادکردنی کاڵا"}
              </button>
            </div>

            <div style={styles.searchBox}>
              <span style={{ fontSize: "20px" }}>🔎</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="گەڕان بە ناوی کاڵا..."
                style={styles.searchInput}
              />
            </div>

            {message && (
              <div style={styles.errorBox}>⚠️ {message}</div>
            )}

            <div style={styles.listHeading}>
              <h3 style={styles.panelTitle}>لیستی کاڵاکان</h3>
              <span style={styles.countBadge}>
                {filteredProducts.length} کاڵا
              </span>
            </div>

            {loading && (
              <p style={styles.emptyText}>تکایە چاوەڕێ بکە...</p>
            )}

            {!loading && filteredProducts.length === 0 && (
              <div style={styles.emptyBox}>
                <div style={{ fontSize: "42px" }}>📦</div>
                <h3 style={{ color: gold }}>هیچ کاڵایەک نەدۆزرایەوە</h3>
                <p style={styles.subtitle}>
                  کاڵایەک زیاد بکە یان وشەیەکی تر بگەڕێ
                </p>
              </div>
            )}

            <div style={styles.productList}>
              {filteredProducts.map((item, index) => (
                <div
                  key={item.id}
                  className="product-card"
                  style={styles.productCard}
                >
                  <div style={styles.productInfo}>
                    <div style={styles.productNumber}>
                      {index + 1}
                    </div>
                    <div>
                      <strong style={styles.productName}>
                        {item.name}
                      </strong>
                      <div style={styles.productCategory}>
                        {item.category}
                      </div>
                    </div>
                  </div>

                  <div style={styles.actions}>
                    <button
                      onClick={() => editProduct(item)}
                      disabled={loading}
                      style={styles.editButton}
                    >
                      ✏️ <span>دەستکاری</span>
                    </button>

                    <button
                      onClick={() => deleteProduct(item.id)}
                      disabled={loading}
                      style={styles.deleteButton}
                    >
                      🗑️ <span>سڕینەوە</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <footer style={styles.footer}>
          <div style={styles.goldLine}></div>
          <p>هۆشەنگ مارکێت © 2026</p>
          <span>بەڕێوەبردنی ئاسان و خێرا</span>
        </footer>
      </div>
    </main>
  );
}
