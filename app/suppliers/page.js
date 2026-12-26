
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

const emptyForm = {
  name: "",
  phone: "",
  sales_rep_name: "",
  driver_name: "",
  driver_phone: "",
  notes: "",
};

function safeText(value) {
  if (value === null || value === undefined) return "";

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

export default function Suppliers() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data?.session) {
        router.replace("/login");
        return;
      }

      setAuthChecking(false);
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
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function load() {
    try {
      const { data, error } = await supabase
        .from("suppliers")
        .select("*")
        .eq("store_id", STORE_ID)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage("هەڵە لە بارکردنی دابینکەران: " + error.message);
        return;
      }

      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage("هەڵە: " + safeText(error?.message));
    }
  }

  useEffect(() => {
    if (!authChecking) load();
  }, [authChecking]);

  function change(key, value) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
  }

  function startEdit(item) {
    setEditingId(item.id);

    setForm({
      name: safeText(item.name),
      phone: safeText(item.phone),
      sales_rep_name: safeText(item.sales_rep_name),
      driver_name: safeText(item.driver_name),
      driver_phone: safeText(item.driver_phone),
      notes: safeText(item.notes),
    });

    setMessage("ئێستا دەتوانیت زانیارییەکان دەستکاری بکەیت");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setMessage("");
  }

  async function save() {
    if (!form.name.trim()) {
      setMessage("تکایە ناوی کۆمپانیا بنووسە");
      return;
    }

    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const safeForm = {
        name: safeText(form.name).trim(),
        phone: safeText(form.phone),
        sales_rep_name: safeText(form.sales_rep_name),
        driver_name: safeText(form.driver_name),
        driver_phone: safeText(form.driver_phone),
        notes: safeText(form.notes),
      };

      let result;

      if (editingId) {
        result = await supabase
          .from("suppliers")
          .update(safeForm)
          .eq("id", editingId)
          .eq("store_id", STORE_ID);
      } else {
        result = await supabase
          .from("suppliers")
          .insert({
            store_id: STORE_ID,
            ...safeForm,
          });
      }

      if (result.error) {
        setMessage("هەڵە لە پاشەکەوتکردن: " + result.error.message);
        return;
      }

      setMessage(
        editingId
          ? "گۆڕانکارییەکان پاشەکەوت کران"
          : "دابینکەر بە سەرکەوتوویی زیادکرا"
      );

      setEditingId(null);
      setForm({ ...emptyForm });

      await load();
    } catch (error) {
      setMessage("هەڵە: " + safeText(error?.message));
    } finally {
      setLoading(false);
    }
  }

  async function remove(id) {
    const confirmed = window.confirm(
      "دڵنیایت؟ هەموو زانیارییەکانی ئەم دابینکەرە دەسڕدرێنەوە."
    );

    if (!confirmed || loading) return;

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase
        .from("suppliers")
        .delete()
        .eq("id", id)
        .eq("store_id", STORE_ID);

      if (error) {
        setMessage("هەڵە لە سڕینەوە: " + error.message);
        return;
      }

      setMessage("دابینکەر سڕایەوە");

      if (editingId === id) cancelEdit();

      await load();
    } catch (error) {
      setMessage("هەڵە: " + safeText(error?.message));
    } finally {
      setLoading(false);
    }
  }

  if (authChecking) {
    return (
      <main style={styles.loading}>
        <div style={styles.spinner}></div>
        <p>تکایە چاوەڕێ بکە...</p>
      </main>
    );
  }

  const filteredItems = items.filter((item) =>
    safeText(item.name).toLowerCase().includes(search.toLowerCase())
  );

  const fields = [
    { key: "name", label: "ناوی کۆمپانیا", icon: "🏢", required: true },
    { key: "phone", label: "ژمارەی تەلەفۆن", icon: "📞" },
    { key: "sales_rep_name", label: "ناوی نوێنەری فرۆشتن", icon: "👤" },
    { key: "driver_name", label: "ناوی شۆفێر", icon: "🚚" },
    { key: "driver_phone", label: "ژمارەی تەلەفۆنی شۆفێر", icon: "📱" },
  ];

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

        button, input, textarea {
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

        input:focus, textarea:focus {
          outline: 1px solid #d6ad55;
          border-color: #d6ad55 !important;
        }

        .supplier-card {
          transition: 0.2s;
        }

        .supplier-card:hover {
          border-color: #d6ad55 !important;
          transform: translateY(-2px);
        }
      `}</style>

      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.headerTop}>
            <div>
              <div style={styles.brand}>HOSHANG MARKET</div>
              <h1 style={styles.headerTitle}>بەڕێوەبردنی دابینکەران</h1>
              <p style={styles.headerText}>
                زانیاری کۆمپانیا و نوێنەرەکانت بەڕێوەببە
              </p>
            </div>
            <div style={styles.logo}>🚚</div>
          </div>

          <div style={styles.goldLine}></div>

          <div style={styles.headerBottom}>
            <span>🟡 هۆشەنگ مارکێت</span>
            <span>سیستەمی دابینکەران</span>
          </div>
        </header>

        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <span style={styles.statIcon}>🏢</span>
            <div>
              <strong style={styles.statNumber}>{items.length}</strong>
              <div style={styles.statLabel}>کۆی دابینکەران</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statIcon}>📋</span>
            <div>
              <strong style={styles.statNumber}>{filteredItems.length}</strong>
              <div style={styles.statLabel}>ئەنجامی گەڕان</div>
            </div>
          </div>
        </div>

        <section style={styles.panel}>
          <div style={styles.panelHeading}>
            <div>
              <p style={styles.smallGold}>
                {editingId ? "دەستکاری" : "زیادکردن"}
              </p>
              <h2 style={styles.panelTitle}>
                {editingId
                  ? "دەستکاری زانیارییەکان"
                  : "زیادکردنی دابینکەری نوێ"}
              </h2>
            </div>
            <div style={styles.panelIcon}>
              {editingId ? "✏️" : "➕"}
            </div>
          </div>

          <div style={styles.formGrid}>
            {fields.map((item) => (
              <label key={item.key} style={styles.fieldLabel}>
                <span>
                  {item.icon} {item.label}
                  {item.required && <span style={{ color: "#e7bd64" }}> *</span>}
                </span>
                <input
                  style={styles.input}
                  placeholder={item.label}
                  value={form[item.key]}
                  onChange={(e) => change(item.key, e.target.value)}
                />
              </label>
            ))}
          </div>

          <label style={styles.fieldLabel}>
            <span>📝 تێبینی</span>
            <textarea
              style={styles.textarea}
              placeholder="تێبینییەکان لێرە بنووسە..."
              value={form.notes}
              onChange={(e) => change("notes", e.target.value)}
            />
          </label>

          <button
            onClick={save}
            disabled={loading}
            style={styles.saveButton}
          >
            {loading
              ? "تکایە چاوەڕێ بکە..."
              : editingId
              ? "✓ پاشەکەوتکردنی گۆڕانکارییەکان"
              : "+ زیادکردنی دابینکەر"}
          </button>

          {editingId && (
            <button
              onClick={cancelEdit}
              disabled={loading}
              style={styles.cancelButton}
            >
              هەڵوەشاندنەوە
            </button>
          )}
        </section>

        {message && (
          <div style={styles.message}>
            {message}
          </div>
        )}

        <div style={styles.listHeading}>
          <div>
            <p style={styles.smallGold}>کۆمپانیاکان</p>
            <h2 style={styles.listTitle}>لیستی دابینکەران</h2>
          </div>
          <span style={styles.countBadge}>{items.length} دابینکەر</span>
        </div>

        <div style={styles.searchBox}>
          <span style={{ fontSize: "20px" }}>🔎</span>
          <input
            style={styles.searchInput}
            placeholder="گەڕان بە ناوی کۆمپانیا..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {filteredItems.length === 0 ? (
          <div style={styles.emptyBox}>
            <div style={{ fontSize: "43px" }}>🏢</div>
            <h3 style={{ color: "#d6ad55" }}>
              هیچ دابینکەرێک نەدۆزرایەوە
            </h3>
            <p style={styles.headerText}>
              دابینکەرێک زیاد بکە یان وشەیەکی تر بگەڕێ
            </p>
          </div>
        ) : (
          <div style={styles.list}>
            {filteredItems.map((item, index) => (
              <article key={item.id} className="supplier-card" style={styles.supplierCard}>
                <div style={styles.cardTop}>
                  <div style={styles.companyInfo}>
                    <div style={styles.companyIcon}>🏢</div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={styles.companyName}>
                        {safeText(item.name)}
                      </h3>
                      <span style={styles.companyNumber}>
                        دابینکەری ژمارە {index + 1}
                      </span>
                    </div>
                  </div>
                  <span style={styles.activeLabel}>دابینکەر</span>
                </div>

                <div style={styles.goldLine}></div>

                <div style={styles.detailsGrid}>
                  <div style={styles.detail}>
                    <span>📞 تەلەفۆن</span>
                    <strong>{safeText(item.phone) || "تۆمار نەکراوە"}</strong>
                  </div>
                  <div style={styles.detail}>
                    <span>👤 نوێنەری فرۆشتن</span>
                    <strong>{safeText(item.sales_rep_name) || "تۆمار نەکراوە"}</strong>
                  </div>
                  <div style={styles.detail}>
                    <span>🚚 شۆفێر</span>
                    <strong>{safeText(item.driver_name) || "تۆمار نەکراوە"}</strong>
                  </div>
                  <div style={styles.detail}>
                    <span>📱 تەلەفۆنی شۆفێر</span>
                    <strong>{safeText(item.driver_phone) || "تۆمار نەکراوە"}</strong>
                  </div>
                </div>

                <div style={styles.notesBox}>
                  <strong style={{ color: "#d6ad55" }}>📝 تێبینی</strong>
                  <p style={styles.notesText}>
                    {safeText(item.notes) || "هیچ تێبینییەک نییە"}
                  </p>
                </div>

                <div style={styles.actions}>
                  <button
                    onClick={() => startEdit(item)}
                    disabled={loading}
                    style={styles.editButton}
                  >
                    ✏️ دەستکاری
                  </button>
                  <button
                    onClick={() => remove(item.id)}
                    disabled={loading}
                    style={styles.deleteButton}
                  >
                    🗑️ سڕینەوە
                  </button>
                </div>
              </article>
            ))}
          </div>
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
  spinner: {
    width: "32px",
    height: "32px",
    border: "3px solid #383024",
    borderTop: "3px solid #d6ad55",
    borderRadius: "50%",
  },
  header: {
    background: "linear-gradient(135deg, #211b11, #111111 65%)",
    border: "1px solid #554326",
    borderRadius: "22px",
    padding: "25px 20px 16px",
    marginBottom: "22px",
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
    fontSize: "23px",
    margin: "12px 0 5px",
    color: "#f5e7c3",
  },
  headerText: {
    color: "#b7aa91",
    fontSize: "13px",
    margin: "6px 0",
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
    margin: "18px 0 12px",
  },
  headerBottom: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    color: "#c4b18a",
    fontSize: "11px",
    flexWrap: "wrap",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "11px",
    marginBottom: "20px",
  },
  statCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "15px",
    padding: "14px",
  },
  statIcon: {
    fontSize: "27px",
  },
  statNumber: {
    display: "block",
    color: "#e6c779",
    fontSize: "21px",
  },
  statLabel: {
    color: "#a99e89",
    fontSize: "11px",
    marginTop: "4px",
  },
  panel: {
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "18px",
    padding: "18px",
    marginBottom: "20px",
  },
  panelHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  smallGold: {
    color: "#d6ad55",
    fontSize: "12px",
    margin: "0 0 5px",
  },
  panelTitle: {
    color: "#e8d5aa",
    fontSize: "17px",
    margin: 0,
  },
  panelIcon: {
    width: "45px",
    height: "45px",
    borderRadius: "13px",
    background: "#302719",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "23px",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
    gap: "12px",
  },
  fieldLabel: {
    display: "block",
    color: "#c8b993",
    fontSize: "13px",
    marginBottom: "13px",
  },
  input: {
    width: "100%",
    padding: "13px",
    marginTop: "8px",
    background: "#0c0c0b",
    color: "#fff",
    border: "1px solid #51432d",
    borderRadius: "10px",
    fontSize: "14px",
    textAlign: "right",
  },
  textarea: {
    width: "100%",
    minHeight: "105px",
    padding: "13px",
    marginTop: "8px",
    background: "#0c0c0b",
    color: "#fff",
    border: "1px solid #51432d",
    borderRadius: "10px",
    fontSize: "14px",
    lineHeight: "1.8",
    resize: "vertical",
    textAlign: "right",
  },
  saveButton: {
    width: "100%",
    padding: "15px",
    marginTop: "5px",
    background: "linear-gradient(135deg, #d9b45f, #a77b2d)",
    color: "#17120a",
    border: "none",
    borderRadius: "10px",
    fontSize: "15px",
    fontWeight: "bold",
  },
  cancelButton: {
    width: "100%",
    padding: "12px",
    marginTop: "9px",
    background: "#292929",
    color: "#ddd",
    border: "1px solid #555",
    borderRadius: "10px",
    fontSize: "14px",
  },
  message: {
    margin: "15px 0",
    padding: "13px",
    background: "#2b2417",
    border: "1px solid #66502b",
    color: "#e8d5aa",
    borderRadius: "10px",
    lineHeight: "1.8",
    overflowWrap: "anywhere",
    fontSize: "13px",
  },
  listHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    margin: "28px 2px 15px",
  },
  listTitle: {
    color: "#f2dfb3",
    fontSize: "21px",
    margin: 0,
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
  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "12px",
    padding: "0 13px",
    marginBottom: "18px",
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
  emptyBox: {
    background: "#171614",
    border: "1px dashed #66502b",
    borderRadius: "16px",
    textAlign: "center",
    padding: "30px 15px",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "13px",
  },
  supplierCard: {
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: "16px",
    padding: "16px",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
  },
  companyInfo: {
    display: "flex",
    alignItems: "center",
    gap: "11px",
    minWidth: 0,
  },
  companyIcon: {
    width: "43px",
    height: "43px",
    borderRadius: "12px",
    background: "#302719",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "22px",
    flexShrink: 0,
  },
  companyName: {
    color: "#f1e6cf",
    fontSize: "1
