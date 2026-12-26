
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
  if (["string", "number", "boolean"].includes(typeof value)) return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

const fields = [
  { key: "name", label: "ناوی کۆمپانیا", icon: "🏢", required: true },
  { key: "phone", label: "ژمارەی تەلەفۆن", icon: "📞" },
  { key: "sales_rep_name", label: "نوێنەری فرۆشتن", icon: "👤" },
  { key: "driver_name", label: "ناوی شۆفێر", icon: "🚚" },
  { key: "driver_phone", label: "تەلەفۆنی شۆفێر", icon: "📱" },
];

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

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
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
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("store_id", STORE_ID)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("هەڵە لە بارکردن: " + error.message);
      return;
    }

    setItems(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    if (!authChecking) load();
  }, [authChecking]);

  function change(key, value) {
    setForm(old => ({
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

    setMessage("زانیارییەکان بۆ دەستکاریکردن ئامادەن");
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
        phone: safeText(form.phone).trim(),
        sales_rep_name: safeText(form.sales_rep_name).trim(),
        driver_name: safeText(form.driver_name).trim(),
        driver_phone: safeText(form.driver_phone).trim(),
        notes: safeText(form.notes).trim(),
      };

      const result = editingId
        ? await supabase
            .from("suppliers")
            .update(safeForm)
            .eq("id", editingId)
            .eq("store_id", STORE_ID)
        : await supabase
            .from("suppliers")
            .insert({
              store_id: STORE_ID,
              ...safeForm,
            });

      if (result.error) {
        setMessage("هەڵە: " + result.error.message);
        return;
      }

      setMessage(
        editingId
          ? "گۆڕانکارییەکان پاشەکەوت کران"
          : "دابینکەر زیادکرا"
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
    if (!window.confirm("دڵنیایت لە سڕینەوەی ئەم دابینکەرە؟")) return;
    if (loading) return;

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

      if (editingId === id) cancelEdit();

      setMessage("دابینکەر سڕایەوە");
      await load();
    } catch (error) {
      setMessage("هەڵە: " + safeText(error?.message));
    } finally {
      setLoading(false);
    }
  }

  if (authChecking) {
    return (
      <main style={s.loading}>
        <div style={s.spinner} />
        <p>تکایە چاوەڕێ بکە...</p>
      </main>
    );
  }

  const filtered = items.filter(item =>
    [
      item.name,
      item.phone,
      item.sales_rep_name,
      item.driver_name,
      item.driver_phone,
    ].some(value =>
      safeText(value).toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <main style={s.main}>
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
        input,
        textarea {
          font-family: inherit;
        }

        button {
          cursor: pointer;
          transition: .2s;
        }

        button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        input:focus,
        textarea:focus {
          outline: 1px solid #d6ad55;
          border-color: #d6ad55 !important;
        }

        input,
        textarea {
          direction: auto;
          unicode-bidi: plaintext;
          word-spacing: normal;
          letter-spacing: normal;
        }

        .supplier-card {
          transition: .2s;
        }

        .supplier-card:hover {
          border-color: #d6ad55 !important;
          transform: translateY(-2px);
        }
      `}</style>

      <div style={s.container}>
        <header style={s.header}>
          <div style={s.headerTop}>
            <div>
              <div style={s.brand}>HOSHANG MARKET</div>
              <h1 style={s.title}>بەڕێوەبردنی دابینکەران</h1>
              <p style={s.sub}>
                هەموو زانیارییەکانی کۆمپانیاکانت لە یەک شوێن
              </p>
            </div>
            <div style={s.logo}>🚚</div>
          </div>

          <div style={s.goldLine} />

          <div style={s.headerBottom}>
            <span>🟡 هۆشەنگ مارکێت</span>
            <span>سیستەمی بەڕێوەبردنی دابینکەران</span>
          </div>
        </header>

        <div style={s.stats}>
          <div style={s.stat}>
            <span style={s.statIcon}>🏢</span>
            <div>
              <strong style={s.statNumber}>{items.length}</strong>
              <small style={s.statLabel}>کۆی دابینکەران</small>
            </div>
          </div>

          <div style={s.stat}>
            <span style={s.statIcon}>🔎</span>
            <div>
              <strong style={s.statNumber}>{filtered.length}</strong>
              <small style={s.statLabel}>ئەنجامی گەڕان</small>
            </div>
          </div>
        </div>

        <section style={s.panel}>
          <div style={s.panelHeading}>
            <div>
              <small style={s.goldText}>
                {editingId ? "دەستکاری" : "زیادکردن"}
              </small>
              <h2 style={s.panelTitle}>
                {editingId
                  ? "دەستکاری دابینکەر"
                  : "تۆمارکردنی دابینکەری نوێ"}
              </h2>
            </div>

            <div style={s.panelIcon}>
              {editingId ? "✏️" : "➕"}
            </div>
          </div>

          <div style={s.formGrid}>
            {fields.map(field => (
              <label key={field.key} style={s.label}>
                <span style={s.formLabel}>
                  {field.icon} {field.label} :
                  {field.required && (
                    <b style={{ color: "#e6c779" }}> *</b>
                  )}
                </span>

                <input
                  type="text"
                  dir="auto"
                  lang="ckb"
                  autoComplete="off"
                  spellCheck={false}
                  style={s.input}
                  placeholder={field.label}
                  value={form[field.key]}
                  onChange={e => change(field.key, e.target.value)}
                />
              </label>
            ))}
          </div>

          <label style={s.label}>
            <span style={s.formLabel}>📝 تێبینی :</span>
            <textarea
              dir="auto"
              lang="ckb"
              spellCheck={false}
              style={s.textarea}
              placeholder="تێبینییەکان بنووسە..."
              value={form.notes}
              onChange={e => change("notes", e.target.value)}
            />
          </label>

          <button
            onClick={save}
            disabled={loading}
            style={s.save}
          >
            {loading
              ? "تکایە چاوەڕێ بکە..."
              : editingId
                ? "✓ پاشەکەوتکردنی گۆڕانکاری"
                : "+ زیادکردنی دابینکەر"}
          </button>

          {editingId && (
            <button
              onClick={cancelEdit}
              disabled={loading}
              style={s.cancel}
            >
              هەڵوەشاندنەوە
            </button>
          )}
        </section>

        {message && (
          <div style={s.message}>{message}</div>
        )}

        <div style={s.listHeading}>
          <div>
            <small style={s.goldText}>کۆمپانیاکان</small>
            <h2 style={s.listTitle}>لیستی دابینکەران</h2>
          </div>

          <span style={s.count}>
            {items.length} دابینکەر
          </span>
        </div>

        <div style={s.searchBox}>
          <span>🔎</span>
          <input
            dir="auto"
            style={s.search}
            placeholder="گەڕان بە ناو، تەلەفۆن یان نوێنەر..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize: 42 }}>🏢</div>
            <h3 style={{ color: "#e6c779" }}>
              هیچ دابینکەرێک نەدۆزرایەوە
            </h3>
            <p style={s.sub}>
              دابینکەرێک زیاد بکە یان وشەیەکی تر بگەڕێ
            </p>
          </div>
        ) : (
          <div style={s.list}>
            {filtered.map((item, index) => (
              <article
                key={item.id}
                className="supplier-card"
                style={s.card}
              >
                <div style={s.cardTop}>
                  <div style={s.company}>
                    <div style={s.companyIcon}>🏢</div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={s.companyName}>
                        {safeText(item.name)}
                      </h3>
                      <small style={s.companyNumber}>
                        دابینکەری ژمارە {index + 1}
                      </small>
                    </div>
                  </div>

                  <span style={s.active}>دابینکەر</span>
                </div>

                <div style={s.goldLine} />

                <div style={s.details}>
                  {[
                    ["📞 تەلەفۆن", item.phone],
                    ["👤 نوێنەری فرۆشتن", item.sales_rep_name],
                    ["🚚 شۆفێر", item.driver_name],
                    ["📱 تەلەفۆنی شۆفێر", item.driver_phone],
                  ].map(([label, value]) => (
                    <div key={label} style={s.detail}>
                      <span style={s.detailLabel}>{label} :</span>
                      <strong style={s.detailValue} dir="auto">
                        {safeText(value) || "تۆمار نەکراوە"}
                      </strong>
                    </div>
                  ))}
                </div>

                <div style={s.notesBox}>
                  <strong style={s.goldText}>📝 تێبینی :</strong>
                  <p style={s.notesText}>
                    {safeText(item.notes) || "هیچ تێبینییەک نییە"}
                  </p>
                </div>

                <div style={s.actions}>
                  <button
                    onClick={() => startEdit(item)}
                    disabled={loading}
                    style={s.edit}
                  >
                    ✏️ دەستکاری
                  </button>

                  <button
                    onClick={() => remove(item.id)}
                    disabled={loading}
                    style={s.delete}
                  >
                    🗑️ سڕینەوە
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <footer style={s.footer}>
          <div style={s.goldLine} />
          <p>هۆشەنگ مارکێت © 2026</p>
          <small>بەڕێوەبردنی ئاسان و خێرا</small>
        </footer>
      </div>
    </main>
  );
}

const s = {
  main: {
    minHeight: "100vh",
    background: "#090909",
    color: "#f5f0e5",
    direction: "rtl",
    padding: "18px 14px 35px",
  },
  container: { maxWidth: 950, margin: "0 auto" },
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
    width: 32,
    height: 32,
    border: "3px solid #383024",
    borderTop: "3px solid #d6ad55",
    borderRadius: "50%",
  },
  header: {
    background: "linear-gradient(135deg,#211b11,#111)",
    border: "1px solid #554326",
    borderRadius: 22,
    padding: "25px 20px 16px",
    marginBottom: 22,
    boxShadow: "0 12px 35px #00000070",
  },
  headerTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  brand: {
    color: "#d6ad55",
    fontSize: 12,
    letterSpacing: 3,
    fontWeight: "bold",
    direction: "ltr",
    textAlign: "right",
  },
  title: {
    fontSize: 23,
    margin: "12px 0 5px",
    color: "#f5e7c3",
  },
  sub: {
    color: "#b7aa91",
    fontSize: 13,
    margin: "6px 0",
  },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 19,
    background: "#382d19",
    border: "1px solid #8b6d35",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 32,
    flexShrink: 0,
  },
  goldLine: {
    height: 1,
    background: "linear-gradient(90deg,transparent,#d6ad55,transparent)",
    margin: "18px 0 12px",
  },
  headerBottom: {
    display: "flex",
    justifyContent: "space-between",
    gap: 8,
    color: "#c4b18a",
    fontSize: 11,
    flexWrap: "wrap",
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: 11,
    marginBottom: 20,
  },
  stat: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: 15,
    padding: 14,
  },
  statIcon: { fontSize: 27 },
  statNumber: {
    display: "block",
    color: "#e6c779",
    fontSize: 21,
  },
  statLabel: {
    display: "block",
    color: "#a99e89",
    fontSize: 11,
    marginTop: 4,
  },
  panel: {
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
  },
  panelHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  goldText: { color: "#d6ad55", fontSize: 12 },
  panelTitle: {
    color: "#e8d5aa",
    fontSize: 17,
    margin: 0,
  },
  panelIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    background: "#302719",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 23,
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,230px),1fr))",
    gap: 12,
  },
  label: {
    display: "block",
    color: "#c8b993",
    fontSize: 13,
    marginBottom: 13,
  },
  formLabel: {
    display: "block",
    marginBottom: 8,
    lineHeight: 1.8,
    wordSpacing: 2,
  },
  input: {
    width: "100%",
    padding: 13,
    marginTop: 4,
    background: "#0c0c0b",
    color: "#fff",
    border: "1px solid #51432d",
    borderRadius: 10,
    fontSize: 16,
    textAlign: "right",
    direction: "auto",
    unicodeBidi: "plaintext",
    wordSpacing: "normal",
    letterSpacing: "normal",
  },
  textarea: {
    width: "100%",
    minHeight: 105,
    padding: 13,
    marginTop: 4,
    background: "#0c0c0b",
    color: "#fff",
    border: "1px solid #51432d",
    borderRadius: 10,
    fontSize: 16,
    lineHeight: 1.8,
    resize: "vertical",
    textAlign: "right",
    direction: "auto",
    unicodeBidi: "plaintext",
    wordSpacing: "normal",
    letterSpacing: "normal",
  },
  save: {
    width: "100%",
    padding: 15,
    marginTop: 5,
    background: "linear-gradient(135deg,#d9b45f,#a77b2d)",
    color: "#17120a",
    border: 0,
    borderRadius: 10,
    fontSize: 15,
    fontWeight: "bold",
  },
  cancel: {
    width: "100%",
    padding: 12,
    marginTop: 9,
    background: "#292929",
    color: "#ddd",
    border: "1px solid #555",
    borderRadius: 10,
    fontSize: 14,
  },
  message: {
    margin: "15px 0",
    padding: 13,
    background: "#2b2417",
    border: "1px solid #66502b",
    color: "#e8d5aa",
    borderRadius: 10,
    lineHeight: 1.8,
    overflowWrap: "anywhere",
    fontSize: 13,
  },
  listHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    margin: "28px 2px 15px",
  },
  listTitle: {
    color: "#f2dfb3",
    fontSize: 21,
    margin: 0,
  },
  count: {
    color: "#e4c77f",
    background: "#2b2417",
    border: "1px solid #66502b",
    borderRadius: 20,
    padding: "8px 12px",
    fontSize: 12,
    whiteSpace: "nowrap",
  },
  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: 12,
    padding: "0 13px",
    marginBottom: 18,
  },
  search: {
    width: "100%",
    padding: "14px 0",
    background: "transparent",
    color: "white",
    border: 0,
    fontSize: 14,
    textAlign: "right",
    outline: "none",
  },
  empty: {
    background: "#171614",
    border: "1px dashed #66502b",
    borderRadius: 16,
    textAlign: "center",
    padding: "30px 15px",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 13,
  },
  card: {
    background: "#171614",
    border: "1px solid #393126",
    borderRadius: 16,
    padding: 16,
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  company: {
    display: "flex",
    alignItems: "center",
    gap: 11,
    minWidth: 0,
  },
  companyIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    background: "#302719",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    flexShrink: 0,
  },
  companyName: {
    color: "#f1e6cf",
    fontSize: 17,
    margin: 0,
    overflowWrap: "anywhere",
  },
  companyNumber: {
    color: "#a99e89",
    fontSize: 11,
  },
  active: {
    color: "#e4c77f",
    background: "#302719",
    border: "1px solid #66502b",
    borderRadius: 20,
    padding: "6px 10px",
    fontSize: 11,
    whiteSpace: "nowrap",
  },
  details: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))",
    gap: 12,
  },
  detail: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "7px",
    background: "#10100f",
    border: "1px solid #302a20",
    borderRadius: 10,
    padding: 12,
    minWidth: 0,
    lineHeight: 1.8,
  },
  detailLabel: {
    color: "#c8b993",
    fontSize: 13,
    flexShrink: 0,
  },
  detailValue: {
    color: "#f5f0e5",
    fontSize: 13,
    overflowWrap: "anywhere",
    minWidth: 0,
  },
  notesBox: {
    background: "#211c13",
    border: "1px solid #49391f",
    borderRadius: 10,
    padding: 12,
    marginTop: 13,
    lineHeight: 1.8,
  },
  notesText: {
    color: "#d1c5ac",
    fontSize: 13,
    lineHeight: 1.8,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    marginBottom: 0,
  },
  actions: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 10,
    marginTop: 14,
  },
  edit: {
    padding: 12,
    border: "1px solid #8b6d35",
    background: "#302719",
    color: "#e6c779",
    borderRadius: 9,
    fontWeight: "bold",
  },
  delete: {
    padding: 12,
    border: "1px solid #743d35",
    background: "#301b19",
    color: "#f0a69b",
    borderRadius: 9,
    fontWeight: "bold",
  },
  footer: {
    textAlign: "center",
    color: "#a99e89",
    fontSize: 12,
    marginTop: 35,
    paddingBottom: 15,
  },
};
