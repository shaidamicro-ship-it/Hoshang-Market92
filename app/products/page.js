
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

export default function Products() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [section, setSection] = useState("");
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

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

  if (authChecking) {
    return (
      <main style={styles.loading}>
        <div style={styles.loader}></div>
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
          background: #090909;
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

        .product-card {
          transition: 0.2s;
        }

        .product-card:hover {
          border-color: #d6ad55 !important;
          transform: translateY(-2px);
        }

        .category-card:hover {
          background: #282117 !important;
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
                <p style={styles.subtitle}>پۆلێک هەڵبژێرە بۆ بینینی کاڵاکان</p>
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
              <div style={styles.errorBox}>
                ⚠️ {message}
              </div>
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
                      ✏️
                      <span>دەستکاری</span>
                    </button>

                    <button
                      onClick={() => deleteProduct(item.id)}
                      disabled={loading}
                      style={styles.deleteButton}
                    >
                      🗑️
                      <span>سڕینەوە</span>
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

const styles = {
  main: {
    minHeight: "100vh",
    background: "#090909",
    color: "#f5f0e5",
    direction: "rtl",
    padding: "18px 14px 30px",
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
    background: "#090909",
    color: "#d6ad55",
    direction: "rtl",
  },
  loader: {
    width: "32px",
    height: "32px",
    border: "3px solid #383024",
    borderTop: "3px solid #d6ad55",
    borderRadius: "50%",
    marginBottom: "12px",
  },
  header: {
    background: "linear-gradient(135deg, #211b11, #111111 65%)",
    border: "1px solid #554326",
    borderRadius: "22px",
    padding: "25px 20px 16px",
    marginBottom: "28px",
    boxShadow: "0 12px 35px #00000070",
  },
  headerTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  brand: {
    color: "#d6ad55",
    fontSize: "12px",
    letterSpacing: "3px",
    fontWeight: "bold",
    direction: "ltr",
    textAlign: "right",
  },
  headerTitle: {
    fontSize: "25px",
    margin: "12px 0 5px",
    color: "#f5e7c3",
  },
  headerText: {
    color: "#b7aa91",
    fontSize: "13px",
    margin: 0,
  },
  logo: {
    width: "65px",
    height: "65px",
    borderRadius: "19px",
    background: "#382d19",
    border: "1px solid #8b6d35",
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
    color: "#c4b18a",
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
    color: "#f2dfb3",
    fontSize: "23px",
    margin: "5px 0",
  },
  subtitle: {
    color: "#9e9789",
    fontSize: "13px",
    margin: "6px 0",
  },
  countBadge: {
    color: "#e4c77f",
    background: "#2b2417",
    border: "1px solid #66502b",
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
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "17px",
    padding: "17px 12px",
    color: "#f0dfbb",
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
    color: "#d6ad55",
    fontSize: "17px",
  },
  backButton: {
    background: "#211b11",
    color: "#e5c67e",
    border: "1px solid #65502d",
    padding: "11px 16px",
    borderRadius: "11px",
    fontSize: "13px",
    marginBottom: "14px",
  },
  smallGold: {
    color: "#d6ad55",
    fontSize: "12px",
    margin: 0,
  },
  categoryLargeIcon: {
    width: "58px",
    height: "58px",
    borderRadius: "17px",
    background: "#2b2417",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "29px",
    border: "1px solid #66502b",
  },
  panel: {
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "17px",
    padding: "18px",
    marginBottom: "16px",
  },
  panelTitle: {
    color: "#e8d5aa",
    fontSize: "16px",
    margin: "0 0 15px",
  },
  input: {
    width: "100%",
    padding: "14px",
    background: "#0c0c0b",
    color: "#fff",
    border: "1px solid #51432d",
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
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "12px",
    padding: "0 13px",
    margin: "18px 0",
  },
  searchInput: {
    width: "100%",
    padding: "14px 0",
    background: "transparent",
    color: "white",
    border: "none",
    fontSize: "14px",
    textAlign: "right",
    outline: "none",
  },
  errorBox: {
    background: "#351919",
    border: "1px solid #783333",
    color: "#ffb5b5",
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
    color: "#d6ad55",
    padding: "15px",
  },
  emptyBox: {
    background: "#171614",
    border: "1px dashed #66502b",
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
    background: "#171614",
    border: "1px solid #393126",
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
    background: "#302719",
    color: "#d6ad55",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontWeight: "bold",
    flexShrink: 0,
  },
  productName: {
    color: "#f1e6cf",
    fontSize: "14px",
    overflowWrap: "anywhere",
  },
  productCategory: {
    color: "#9d927c",
    fontSize: "11px",
    marginTop: "5px",
  },
  actions: {
    display: "flex",
    gap: "6px",
    flexWrap: "wrap",
  },
  editButton: {
    background: "#263044",
    color: "#c4d6ff",
    border: "1px solid #394f78",
    borderRadius: "8px",
    padding: "8px 9px",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  deleteButton: {
    background: "#351d1d",
    color: "#ffb5b5",
    border: "1px solid #713535",
    borderRadius: "8px",
    padding: "8px 9px",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  footer: {
    textAlign: "center",
    color: "#887b63",
    fontSize: "12px",
    marginTop: "40px",
    paddingBottom: "15px",
  },
};
