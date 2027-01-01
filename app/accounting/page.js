
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";
const BUCKET = "supplier-debt-receipts";

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// جیاکردنەوەی هەر سێ ژمارە بە کۆما
function formatAmountInput(value) {
  let raw = String(value ?? "").replace(/,/g, "").replace(/[^\d.]/g, "");

  const parts = raw.split(".");
  const integerPart = (parts[0] || "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimalPart = parts.length > 1 ? "." + parts.slice(1).join("") : "";

  return integerPart + decimalPart;
}

// لابردنی کۆما بۆ هەژمارکردن و پاشەکەوتکردن
function parseAmount(value) {
  return Number(String(value ?? "").replace(/,/g, "")) || 0;
}

const money = (value) =>
  Number(value || 0).toLocaleString("en-US") + " د.ع";

const palettes = {
  light: {
    bg: "#f3f7f4",
    surface: "#ffffff",
    surfaceAlt: "#edf3ef",
    text: "#173b2b",
    muted: "#64756b",
    border: "#dce7df",
    input: "#ffffff",
    gold: "#9a741c",
    goldBg: "#f7f0dc",
    goldBorder: "#dfd0a6",
    green: "#168044",
    orange: "#b85d20",
    pink: "#a23e72",
    blue: "#315d9b",
    danger: "#b42323",
    shadow: "0 4px 15px #173b2b12",
    modal: "#000000bb",
  },
  dark: {
    bg: "#121816",
    surface: "#1c2722",
    surfaceAlt: "#26332c",
    text: "#e5eee8",
    muted: "#a6b5aa",
    border: "#39483f",
    input: "#202c26",
    gold: "#e5bd52",
    goldBg: "#302a19",
    goldBorder: "#67552d",
    green: "#80d99a",
    orange: "#ffad70",
    pink: "#e6a8ca",
    blue: "#a8c7ff",
    danger: "#ff9999",
    shadow: "0 4px 15px #00000033",
    modal: "#000000dd",
  },
};

export default function AccountingPage() {
  const router = useRouter();
  const today = localDate();

  const [theme, setTheme] = useState("light");
  const c = palettes[theme];

  const [authChecking, setAuthChecking] = useState(true);
  const [section, setSection] = useState("menu");

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [type, setType] = useState("sale");
  const [amount, setAmount] = useState("");
  const [entryDate, setEntryDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [period, setPeriod] = useState("today");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const [suppliers, setSuppliers] = useState([]);
  const [debts, setDebts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [debtLoading, setDebtLoading] = useState(true);
  const [debtError, setDebtError] = useState("");
  const [debtSaving, setDebtSaving] = useState(false);

  const [supplierId, setSupplierId] = useState("");
  const [debtAmount, setDebtAmount] = useState("");
  const [debtDate, setDebtDate] = useState(today);
  const [debtNotes, setDebtNotes] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [selectedDebt, setSelectedDebt] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(today);
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptLoading, setReceiptLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("hoshang-theme");
    const current = saved === "dark" ? "dark" : "light";
    setTheme(current);
    document.documentElement.classList.toggle("dark", current === "dark");

    const syncTheme = () => {
      const next =
        localStorage.getItem("hoshang-theme") === "dark"
          ? "dark"
          : "light";
      setTheme(next);
      document.documentElement.classList.toggle("dark", next === "dark");
    };

    window.addEventListener("storage", syncTheme);
    window.addEventListener("hoshang-theme-change", syncTheme);

    return () => {
      window.removeEventListener("storage", syncTheme);
      window.removeEventListener("hoshang-theme-change", syncTheme);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data?.session) {
        router.replace("/login");
      } else {
        setAuthChecking(false);
      }
    }

    checkSession();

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

  async function loadEntries() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("daily_finances")
      .select("*")
      .eq("store_id", STORE_ID)
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      setError("هەڵە لە وەرگرتنی زانیارییەکان: " + error.message);
    } else {
      setEntries(data || []);
    }

    setLoading(false);
  }

  async function loadDebts() {
    setDebtLoading(true);
    setDebtError("");

    const [supplierResult, debtResult, paymentResult] =
      await Promise.all([
        supabase
          .from("suppliers")
          .select("*")
          .eq("store_id", STORE_ID)
          .order("name"),

        supabase
          .from("supplier_debts")
          .select("*")
          .eq("store_id", STORE_ID)
          .order("debt_date", { ascending: false }),

        supabase
          .from("supplier_debt_payments")
          .select("*")
          .eq("store_id", STORE_ID)
          .order("payment_date", { ascending: false }),
      ]);

    if (supplierResult.error) {
      setDebtError("هەڵە لە دابینکەرەکان: " + supplierResult.error.message);
    } else {
      setSuppliers(supplierResult.data || []);
    }

    if (debtResult.error) {
      setDebtError("هەڵە لە قەرزەکان: " + debtResult.error.message);
    } else {
      setDebts(debtResult.data || []);
    }

    if (paymentResult.error) {
      setDebtError("هەڵە لە پارەدانەکان: " + paymentResult.error.message);
    } else {
      setPayments(paymentResult.data || []);
    }

    setDebtLoading(false);
  }

  useEffect(() => {
    if (!authChecking) {
      loadEntries();
      loadDebts();
    }
  }, [authChecking]);

  function resetForm() {
    setType("sale");
    setAmount("");
    setEntryDate(today);
    setNotes("");
    setEditingId(null);
  }

  async function saveEntry(e) {
    e.preventDefault();

    const numericAmount = parseAmount(amount);

    if (!numericAmount || numericAmount <= 0) {
      alert("تکایە بڕێکی دروست بنووسە.");
      return;
    }

    setSaving(true);
    setError("");

    const record = {
      store_id: STORE_ID,
      entry_type: type,
      amount: numericAmount,
      entry_date: entryDate,
      notes: notes.trim(),
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("daily_finances")
          .update(record)
          .eq("id", editingId)
          .eq("store_id", STORE_ID)
      : await supabase
          .from("daily_finances")
          .insert(record);

    if (result.error) {
      setError("تۆمارکردن سەرکەوتوو نەبوو: " + result.error.message);
    } else {
      resetForm();
      await loadEntries();
    }

    setSaving(false);
  }

  function editEntry(item) {
    setEditingId(item.id);
    setType(item.entry_type);
    setAmount(formatAmountInput(item.amount));
    setEntryDate(item.entry_date);
    setNotes(item.notes || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteEntry(id) {
    if (!window.confirm("دڵنیایت لە سڕینەوەی ئەم تۆمارە؟")) return;

    const { error } = await supabase
      .from("daily_finances")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) {
      setError("سڕینەوە سەرکەوتوو نەبوو: " + error.message);
    } else {
      if (editingId === id) resetForm();
      await loadEntries();
    }
  }

  function choosePeriod(value) {
    setPeriod(value);

    if (value === "today") {
      setStartDate(today);
      setEndDate(today);
    }

    if (value === "7days") {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      setStartDate(localDate(d));
      setEndDate(today);
    }

    if (value === "month") {
      const d = new Date();
      d.setDate(1);
      setStartDate(localDate(d));
      setEndDate(today);
    }
  }

  const filtered = entries.filter(
    (item) =>
      item.entry_date >= startDate &&
      item.entry_date <= endDate
  );

  const sales = filtered
    .filter((item) => item.entry_type === "sale")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expenses = filtered
    .filter((item) => item.entry_type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const difference = sales - expenses;

  const dailyTotals = Object.values(
    filtered.reduce((groups, item) => {
      const date = item.entry_date;

      if (!groups[date]) {
        groups[date] = { date, sales: 0, expenses: 0 };
      }

      if (item.entry_type === "sale") {
        groups[date].sales += Number(item.amount);
      } else {
        groups[date].expenses += Number(item.amount);
      }

      return groups;
    }, {})
  ).sort((a, b) => b.date.localeCompare(a.date));

  function getSupplierName(id) {
    const supplier = suppliers.find((s) => s.id === id);
    return supplier ? supplier.name : "دابینکەری نەناسراو";
  }

  function getPaidAmount(debtId) {
    return payments
      .filter((p) => p.debt_id === debtId)
      .reduce((sum, p) => sum + Number(p.amount), 0);
  }

  function getRemaining(debt) {
    return Math.max(0, Number(debt.amount) - getPaidAmount(debt.id));
  }

  function resetDebtForm() {
    setSupplierId("");
    setDebtAmount("");
    setDebtDate(today);
    setDebtNotes("");
    setReceipt(null);
  }

  async function saveDebt(e) {
    e.preventDefault();

    const numericDebtAmount = parseAmount(debtAmount);

    if (!supplierId) {
      alert("تکایە دابینکەرێک هەڵبژێرە.");
      return;
    }

    if (!numericDebtAmount || numericDebtAmount <= 0) {
      alert("تکایە بڕی قەرز بە دروستی بنووسە.");
      return;
    }

    if (receipt && !receipt.type.startsWith("image/")) {
      alert("تکایە تەنها وێنە هەڵبژێرە.");
      return;
    }

    setDebtSaving(true);
    setDebtError("");

    const { data, error } = await supabase
      .from("supplier_debts")
      .insert({
        store_id: STORE_ID,
        supplier_id: supplierId,
        amount: numericDebtAmount,
        debt_date: debtDate,
        notes: debtNotes.trim(),
      })
      .select()
      .single();

    if (error) {
      setDebtError("تۆمارکردنی قەرز سەرکەوتوو نەبوو: " + error.message);
      setDebtSaving(false);
      return;
    }

    if (receipt) {
      const extension = receipt.name.split(".").pop().toLowerCase();
      const filePath =
        STORE_ID + "/" + data.id + "/" +
        Date.now() + "." + extension;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, receipt, {
          contentType: receipt.type,
          upsert: false,
        });

      if (uploadError) {
        setDebtError(
          "قەرزەکە تۆمار کرا، بەڵام وێنەکە بار نەکرا: " +
          uploadError.message
        );
      } else {
        const { error: updateError } = await supabase
          .from("supplier_debts")
          .update({ receipt_path: filePath })
          .eq("id", data.id)
          .eq("store_id", STORE_ID);

        if (updateError) {
          setDebtError(
            "قەرزەکە تۆمار کرا، بەڵام پەیوەستکردنی وێنەکە سەرکەوتوو نەبوو: " +
            updateError.message
          );
        }
      }
    }

    resetDebtForm();
    await loadDebts();
    setDebtSaving(false);
  }

  async function savePayment(e) {
    e.preventDefault();

    if (!selectedDebt) return;

    const remaining = getRemaining(selectedDebt);
    const value = parseAmount(paymentAmount);

    if (!value || value <= 0) {
      alert("تکایە بڕی پارەدان بنووسە.");
      return;
    }

    if (value > remaining) {
      alert("بڕی پارەدان نابێت لە ماوەی قەرز زیاتر بێت.");
      return;
    }

    setPaymentSaving(true);
    setDebtError("");

    const { error } = await supabase
      .from("supplier_debt_payments")
      .insert({
        store_id: STORE_ID,
        debt_id: selectedDebt.id,
        amount: value,
        payment_date: paymentDate,
        notes: paymentNotes.trim(),
      });

    if (error) {
      setDebtError("پارەدان تۆمار نەکرا: " + error.message);
    } else {
      setPaymentAmount("");
      setPaymentDate(today);
      setPaymentNotes("");
      setSelectedDebt(null);
      await loadDebts();
    }

    setPaymentSaving(false);
  }

  async function viewReceipt(path) {
    if (!path) return;

    setReceiptLoading(true);
    setReceiptUrl("");

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 600);

    if (error) {
      setDebtError("کردنەوەی وێنە سەرکەوتوو نەبوو: " + error.message);
    } else {
      setReceiptUrl(data.signedUrl);
    }

    setReceiptLoading(false);
  }

  const page = {
    minHeight: "100vh",
    background: c.bg,
    color: c.text,
    padding: "18px 13px 40px",
    direction: "rtl",
    fontFamily: "Arial, sans-serif",
    transition: "background .2s, color .2s",
  };

  const container = {
    maxWidth: 760,
    margin: "auto",
  };

  const card = {
    background: c.surface,
    color: c.text,
    border: `1px solid ${c.border}`,
    borderRadius: 15,
    padding: 17,
    marginBottom: 14,
    boxShadow: c.shadow,
  };

  const heading = {
    color: c.gold,
    fontSize: 18,
    marginTop: 0,
  };

  const label = {
    display: "block",
    color: c.gold,
    fontWeight: "bold",
    fontSize: 14,
    marginTop: 14,
    marginBottom: 7,
  };

  const input = {
    width: "100%",
    padding: 13,
    border: `1px solid ${c.border}`,
    borderRadius: 9,
    fontSize: 16,
    boxSizing: "border-box",
    background: c.input,
    color: c.text,
    outline: "none",
  };

  const button = {
    border: `1px solid ${c.goldBorder}`,
    borderRadius: 9,
    padding: "12px 15px",
    fontSize: 14,
    cursor: "pointer",
    fontWeight: "bold",
    background: c.goldBg,
    color: c.gold,
  };

  const primary = {
    width: "100%",
    background: c.gold,
    color: theme === "dark" ? "#151515" : "#ffffff",
    border: "none",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    fontWeight: "bold",
    cursor: "pointer",
    marginTop: 15,
  };

  const muted = {
    color: c.muted,
    fontSize: 13,
  };

  const header = {
    background: c.surfaceAlt,
    border: `1px solid ${c.goldBorder}`,
    borderRadius: 17,
    padding: 22,
    marginBottom: 18,
    boxShadow: c.shadow,
  };

  const summaryCard = (labelText, value, color = c.gold) => (
    <div
      style={{
        background: c.surfaceAlt,
        border: `1px solid ${c.border}`,
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
      }}
    >
      <div style={{ color: c.muted, fontSize: 14 }}>
        {labelText}
      </div>
      <h2 style={{ color, margin: "8px 0 0", fontSize: 21 }}>
        {money(value)}
      </h2>
    </div>
  );

  if (authChecking) {
    return (
      <main style={{
        ...page,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

  return (
    <main dir="rtl" style={page}>
      <style>{`
        * {
          box-sizing: border-box;
        }
        input, select, textarea, button {
          font-family: Arial, sans-serif;
        }
        input:focus, select:focus, textarea:focus {
          border-color: ${c.gold} !important;
          outline: 2px solid ${c.gold}22;
        }
        button:disabled {
          cursor: not-allowed;
          opacity: .6;
        }
        details summary {
          padding: 5px 0;
        }
        option {
          background: ${c.surface};
          color: ${c.text};
        }
      `}</style>

      <div style={container}>
        <a
          href="/"
          style={{
            display: "inline-block",
            color: c.gold,
            textDecoration: "none",
            fontWeight: "bold",
            marginBottom: 15,
          }}
        >
          ← گەڕانەوە بۆ سەرەتا
        </a>

        <header style={header}>
          <div style={{ fontSize: 28, marginBottom: 9 }}>💰</div>
          <h1 style={{ color: c.gold, margin: "0 0 8px", fontSize: 23 }}>
            ژمێریاری هۆشەنگ مارکێت
          </h1>
          <p style={{ color: c.muted, margin: 0, fontSize: 13 }}>
            بەڕێوەبردنی ژمێریاری و قەرزەکان
          </p>
        </header>

        {section !== "menu" && (
          <button
            type="button"
            onClick={() => {
              setSection("menu");
              setDebtError("");
              setError("");
            }}
            style={{ ...button, width: "100%", marginBottom: 14 }}
          >
            ← گەڕانەوە بۆ بەشی ژمێریاری
          </button>
        )}

        {error && (
          <div style={{
            ...card,
            color: c.danger,
            borderColor: c.danger,
          }}>
            {error}
          </div>
        )}

        {debtError && (
          <div style={{
            ...card,
            color: c.danger,
            borderColor: c.danger,
          }}>
            {debtError}
          </div>
        )}

        {section === "menu" && (
          <>
            <button
              type="button"
              onClick={() => setSection("finance")}
              style={{
                ...card,
                width: "100%",
                textAlign: "right",
                cursor: "pointer",
                display: "block",
                borderRight: `5px solid ${c.gold}`,
              }}
            >
              <div style={{ fontSize: 27, marginBottom: 10 }}>💵</div>
              <strong style={{ color: c.gold, fontSize: 18 }}>
                بەڕێوەبردنی فرۆش و خەرجییەکان
              </strong>
              <p style={muted}>
                تۆمارکردن، مێژوو و کۆی فرۆش و خەرجی
              </p>
              <span style={{ color: c.gold }}>کردنەوە ←</span>
            </button>

            <button
              type="button"
              onClick={() => setSection("debts")}
              style={{
                ...card,
                width: "100%",
                textAlign: "right",
                cursor: "pointer",
                display: "block",
                borderRight: `5px solid ${c.pink}`,
              }}
            >
              <div style={{ fontSize: 27, marginBottom: 10 }}>📒</div>
              <strong style={{ color: c.pink, fontSize: 18 }}>
                تۆماری قەرزی کۆمپانیا دابینکەرەکان
              </strong>
              <p style={muted}>
                قەرز، پارەدان، ماوەی قەرز و بەڵگەنامەکان
              </p>
              <span style={{ color: c.pink }}>کردنەوە ←</span>
            </button>
          </>
        )}

        {section === "finance" && (
          <>
            <section style={card}>
              <h3 style={heading}>
                {editingId ? "✏️ دەستکاریکردنی تۆمار" : "➕ تۆمارکردنی نوێ"}
              </h3>

              <form onSubmit={saveEntry}>
                <label style={label}>جۆری تۆمار</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={input}
                >
                  <option value="sale">فرۆش</option>
                  <option value="expense">خەرجی</option>
                </select>

                <label style={label}>بڕی پارە (دینار)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                  placeholder="وەک: 1,000,000"
                  required
                  style={input}
                />

                <label style={label}>بەروار</label>
                <input
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                  style={input}
                />

                <label style={label}>تێبینی (ئارەزوومەندانە)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="تێبینییەک بنووسە..."
                  rows={3}
                  style={{ ...input, resize: "vertical" }}
                />

                <button
                  type="submit"
                  disabled={saving}
                  style={primary}
                >
                  {saving
                    ? "چاوەڕێ بکە..."
                    : editingId
                    ? "پاشەکەوتی گۆڕانکاری"
                    : "تۆمارکردن"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    style={{ ...button, width: "100%", marginTop: 8 }}
                  >
                    هەڵوەشاندنەوەی دەستکاری
                  </button>
                )}
              </form>
            </section>

            <section style={card}>
              <h3 style={heading}>📊 کۆی فرۆش و خەرجی</h3>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 7,
                marginBottom: 15,
              }}>
                {[
                  ["today", "ئەمڕۆ"],
                  ["7days", "٧ ڕۆژی ڕابردوو"],
                  ["month", "ئەم مانگە"],
                  ["custom", "ماوەی دیاریکراو"],
                ].map(([value, labelText]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => choosePeriod(value)}
                    style={{
                      ...button,
                      background: period === value ? c.gold : c.goldBg,
                      color: period === value
                        ? (theme === "dark" ? "#151515" : "#ffffff")
                        : c.gold,
                    }}
                  >
                    {labelText}
                  </button>
                ))}
              </div>

              {period === "custom" && (
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 9,
                  marginBottom: 15,
                }}>
                  <div>
                    <label style={label}>لە بەرواری</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      style={input}
                    />
                  </div>
                  <div>
                    <label style={label}>تا بەرواری</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      style={input}
                    />
                  </div>
                </div>
              )}

              {startDate > endDate && (
                <p style={{ color: c.danger }}>
                  بەرواری دەستپێک نابێت لە بەرواری کۆتایی دواتر بێت.
                </p>
              )}

              {summaryCard("کۆی فرۆش", sales, c.green)}
              {summaryCard("کۆی خەرجی", expenses, c.orange)}
              {summaryCard("جیاوازی فرۆش و خەرجی", difference, c.gold)}

              <p style={muted}>
                ئەم ژمارانە تەنها لەسەر بنەمای ئەو تۆمارانەن کە داخڵت کردوون؛
                جیاوازییەکە قازانجی ڕاستەقینە نییە.
              </p>
            </section>

            <section style={card}>
              <h3 style={heading}>📅 کۆی ڕۆژانە</h3>

              {dailyTotals.length === 0 ? (
                <p style={muted}>هیچ تۆمارێک لەم ماوەیەدا نییە.</p>
              ) : (
                dailyTotals.map((day) => (
                  <div
                    key={day.date}
                    style={{
                      borderBottom: `1px solid ${c.border}`,
                      padding: "12px 0",
                    }}
                  >
                    <strong style={{ color: c.gold }}>{day.date}</strong>
                    <p style={{ color: c.green }}>
                      فرۆش: {money(day.sales)}
                    </p>
                    <p style={{ color: c.orange }}>
                      خەرجی: {money(day.expenses)}
                    </p>
                    <p style={{ color: c.gold }}>
                      جیاوازی: {money(day.sales - day.expenses)}
                    </p>
                  </div>
                ))
              )}
            </section>

            <section style={card}>
              <h3 style={heading}>📋 مێژووی تۆمارەکان</h3>

              {loading ? (
                <p style={muted}>چاوەڕێ بکە...</p>
              ) : entries.length === 0 ? (
                <p style={muted}>هێشتا هیچ تۆمارێک نییە.</p>
              ) : (
                entries.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      borderBottom: `1px solid ${c.border}`,
                      padding: "13px 0",
                    }}
                  >
                    <strong style={{
                      color: item.entry_type === "sale" ? c.green : c.orange,
                    }}>
                      {item.entry_type === "sale" ? "فرۆش" : "خەرجی"}
                    </strong>

                    <h3 style={{ color: c.gold, margin: "7px 0" }}>
                      {money(item.amount)}
                    </h3>

                    <div style={muted}>{item.entry_date}</div>

                    {item.notes && (
                      <p style={{ color: c.text }}>{item.notes}</p>
                    )}

                    <div style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 8,
                      marginTop: 10,
                    }}>
                      <button
                        type="button"
                        onClick={() => editEntry(item)}
                        style={button}
                      >
                        ✏️ دەستکاری
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteEntry(item.id)}
                        style={{
                          ...button,
                          color: c.danger,
                          borderColor: c.danger,
                        }}
                      >
                        سڕینەوە
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            <button
              type="button"
              onClick={loadEntries}
              style={primary}
            >
              نوێکردنەوەی زانیارییەکان
            </button>
          </>
        )}

        {section === "debts" && (
          <>
            <section style={card}>
              <h3 style={heading}>➕ تۆمارکردنی قەرزی نوێ</h3>

              <form onSubmit={saveDebt}>
                <label style={label}>کۆمپانیا / دابینکەر</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  required
                  style={input}
                >
                  <option value="">دابینکەر هەڵبژێرە</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>

                {suppliers.length === 0 && !debtLoading && (
                  <p style={{ color: c.danger, fontSize: 13 }}>
                    هیچ دابینکەرێک تۆمار نەکراوە. سەرەتا دابینکەر زیاد بکە.
                  </p>
                )}

                <label style={label}>بڕی قەرز (دینار)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={debtAmount}
                  onChange={(e) => setDebtAmount(formatAmountInput(e.target.value))}
                  placeholder="وەک: 1,000,000"
                  style={input}
                />

                <label style={label}>بەرواری قەرز</label>
                <input
                  type="date"
                  required
                  value={debtDate}
                  onChange={(e) => setDebtDate(e.target.value)}
                  style={input}
                />

                <label style={label}>تێبینی</label>
                <textarea
                  value={debtNotes}
                  onChange={(e) => setDebtNotes(e.target.value)}
                  placeholder="ژمارەی پسووڵە یان وردەکاری..."
                  rows={2}
                  style={input}
                />

                <label style={label}>
                  وێنەی پسووڵە یان بەڵگەی قەرز
                </label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                  style={input}
                />

                {receipt && (
                  <p style={{ color: c.green, fontSize: 13 }}>
                    وێنە هەڵبژێردرا: {receipt.name}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={debtSaving || suppliers.length === 0}
                  style={primary}
                >
                  {debtSaving ? "تکایە چاوەڕێ بکە..." : "تۆمارکردنی قەرز"}
                </button>
              </form>
            </section>

            <section style={card}>
              <h3 style={heading}>📊 پوختەی قەرزەکان</h3>

              {summaryCard(
                "کۆی قەرزی سەرەتایی",
                debts.reduce((s, d) => s + Number(d.amount), 0)
              )}

              {summaryCard(
                "کۆی پارەی دراو",
                payments.reduce((s, p) => s + Number(p.amount), 0),
                c.green
              )}

              {summaryCard(
                "کۆی قەرزی ماوە",
                debts.reduce((s, d) => s + getRemaining(d), 0),
                c.orange
              )}
            </section>

            <section style={card}>
              <h3 style={heading}>📚 مێژووی قەرزەکان</h3>

              {debtLoading ? (
                <p style={muted}>چاوەڕێ بکە...</p>
              ) : debts.length === 0 ? (
                <p style={muted}>هێشتا هیچ قەرزێک تۆمار نەکراوە.</p>
              ) : (
                debts.map((debt) => {
                  const paid = getPaidAmount(debt.id);
                  const remaining = getRemaining(debt);
                  const debtPayments = payments.filter(
                    (p) => p.debt_id === debt.id
                  );

                  return (
                    <div
                      key={debt.id}
                      style={{
                        borderBottom: `1px solid ${c.border}`,
                        padding: "15px 0",
                      }}
                    >
                      <strong style={{ color: c.gold, fontSize: 17 }}>
                        {getSupplierName(debt.supplier_id)}
                      </strong>

                      <p style={muted}>
                        بەرواری قەرز: {debt.debt_date}
                      </p>

                      <p style={{ color: c.blue }}>
                        قەرزی سەرەتایی: {money(debt.amount)}
                      </p>

                      <p style={{ color: c.green }}>
                        پارەی دراو: {money(paid)}
                      </p>

                      <div style={{
                        background: c.surfaceAlt,
                        border: `1px solid ${c.border}`,
                        padding: 12,
                        borderRadius: 9,
                        color: remaining > 0 ? c.orange : c.green,
                      }}>
                        <strong>
                          {remaining > 0 ? "قەرزی ماوە: " : "قەرز تەواو دراوە: "}
                          {money(remaining)}
                        </strong>
                      </div>

                      {debt.notes && (
                        <p style={{ color: c.text, fontSize: 13 }}>
                          {debt.notes}
                        </p>
                      )}

                      {debt.receipt_path && (
                        <button
                          type="button"
                          onClick={() => viewReceipt(debt.receipt_path)}
                          style={{
                            ...button,
                            width: "100%",
                            marginTop: 9,
                          }}
                        >
                          بینینی وێنەی بەڵگە
                        </button>
                      )}

                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDebt(debt);
                            setPaymentAmount("");
                            setPaymentDate(today);
                            setPaymentNotes("");
                          }}
                          style={primary}
                        >
                          تۆمارکردنی پارەدان
                        </button>
                      )}

                      {debtPayments.length > 0 && (
                        <details style={{ marginTop: 12 }}>
                          <summary style={{
                            color: c.gold,
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}>
                            مێژووی پارەدان ({debtPayments.length})
                          </summary>

                          {debtPayments.map((payment) => (
                            <div
                              key={payment.id}
                              style={{
                                background: c.surfaceAlt,
                                border: `1px solid ${c.border}`,
                                color: c.text,
                                padding: 11,
                                borderRadius: 9,
                                marginTop: 8,
                              }}
                            >
                              <strong style={{ color: c.green }}>
                                {money(payment.amount)}
                              </strong>

                              <div style={muted}>
                                بەروار: {payment.payment_date}
                              </div>

                              {payment.notes && (
                                <p style={{ color: c.text, fontSize: 13 }}>
                                  {payment.notes}
                                </p>
                              )}
                            </div>
                          ))}
                        </details>
                      )}
                    </div>
                  );
                })
              )}
            </section>

            <button
              type="button"
              onClick={loadDebts}
              style={primary}
            >
              نوێکردنەوەی زانیارییەکان
            </button>
          </>
        )}

        {selectedDebt && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: c.modal,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 15,
          }}>
            <section style={{
              ...card,
              width: "100%",
              maxWidth: 450,
              maxHeight: "90vh",
              overflowY: "auto",
              margin: 0,
            }}>
              <h3 style={heading}>تۆمارکردنی پارەدانی قەرز</h3>

              <p style={{ color: c.text }}>
                دابینکەر:{" "}
                <strong style={{ color: c.gold }}>
                  {getSupplierName(selectedDebt.supplier_id)}
                </strong>
              </p>

              <p style={{ color: c.orange }}>
                قەرزی ماوە: {money(getRemaining(selectedDebt))}
              </p>

              <form onSubmit={savePayment}>
                <label style={label}>بڕی پارەدان (دینار)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(formatAmountInput(e.target.value))}
                  placeholder="وەک: 1,000,000"
                  style={input}
                />

                <label style={label}>بەرواری پارەدان</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  style={input}
                />

                <label style={label}>تێبینی</label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  rows={2}
                  placeholder="تێبینییەک بنووسە..."
                  style={input}
                />

                <button
                  type="submit"
                  disabled={paymentSaving}
                  style={primary}
                >
                  {paymentSaving ? "چاوەڕێ بکە..." : "پاشەکەوتکردنی پارەدان"}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDebt(null)}
                  style={{ ...button, width: "100%", marginTop: 8 }}
                >
                  داخستن
                </button>
              </form>
            </section>
          </div>
        )}

        {receiptUrl && (
          <div
            onClick={() => setReceiptUrl("")}
            style={{
              position: "fixed",
              inset: 0,
              background: "#000000ee",
              zIndex: 1100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 15,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ width: "100%", maxWidth: 600 }}
            >
              <button
                type="button"
                onClick={() => setReceiptUrl("")}
                style={{ ...button, marginBottom: 10 }}
              >
                داخستن ✕
              </button>

              <img
                src={receiptUrl}
                alt="وێنەی بەڵگەی قەرز"
                style={{
                  width: "100%",
                  maxHeight: "80vh",
                  objectFit: "contain",
                  background: "white",
                  borderRadius: 10,
                }}
              />
            </div>
          </div>
        )}

        {receiptLoading && (
          <div style={{
            position: "fixed",
            bottom: 20,
            left: 15,
            right: 15,
            background: c.surfaceAlt,
            border: `1px solid ${c.goldBorder}`,
            color: c.gold,
            padding: 14,
            borderRadius: 10,
            textAlign: "center",
            zIndex: 1200,
          }}>
            چاوەڕێ بکە، وێنەکە دەکرێتەوە...
          </div>
        )}
      </div>
    </main>
  );
}
