
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";
const BUCKET = "supplier-debt-receipts";
const GOLD = "#d4af37";

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const money = (value) =>
  Number(value || 0).toLocaleString("en-US") + " د.ع";

const styles = {
  page: {
    minHeight: "100vh",
    background: "#090909",
    color: "#f5f5f5",
    padding: "18px 13px 40px",
    direction: "rtl",
    fontFamily: "Arial, sans-serif",
  },
  container: { maxWidth: 760, margin: "auto" },
  header: {
    background: "linear-gradient(135deg,#211b0d,#090909)",
    border: "1px solid #806b32",
    borderRadius: 17,
    padding: 22,
    marginBottom: 18,
    boxShadow: "0 5px 22px #000",
  },
  title: { color: GOLD, margin: "0 0 8px", fontSize: 23 },
  subtitle: { color: "#b7aa83", margin: 0, fontSize: 13 },
  card: {
    background: "#151515",
    border: "1px solid #383126",
    borderRadius: 15,
    padding: 17,
    marginBottom: 14,
    boxShadow: "0 4px 15px #00000055",
  },
  heading: { color: GOLD, fontSize: 18, marginTop: 0 },
  label: {
    display: "block",
    color: "#dfc879",
    fontWeight: "bold",
    fontSize: 14,
    marginTop: 14,
    marginBottom: 7,
  },
  input: {
    width: "100%",
    padding: 13,
    border: "1px solid #51462d",
    borderRadius: 9,
    fontSize: 16,
    boxSizing: "border-box",
    background: "#090909",
    color: "white",
    outline: "none",
  },
  button: {
    border: "1px solid #66552d",
    borderRadius: 9,
    padding: "12px 15px",
    fontSize: 14,
    cursor: "pointer",
    fontWeight: "bold",
    background: "#272115",
    color: GOLD,
  },
  primary: {
    width: "100%",
    background: GOLD,
    color: "#111",
    border: "none",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    fontWeight: "bold",
    cursor: "pointer",
    marginTop: 15,
  },
  muted: { color: "#aaa", fontSize: 13 },
};

export default function AccountingPage() {
  const router = useRouter();
  const today = localDate();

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

    if (!amount || Number(amount) <= 0) {
      alert("تکایە بڕێکی دروست بنووسە.");
      return;
    }

    setSaving(true);
    setError("");

    const record = {
      store_id: STORE_ID,
      entry_type: type,
      amount: Number(amount),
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
    setAmount(String(item.amount));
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

    if (!supplierId) {
      alert("تکایە دابینکەرێک هەڵبژێرە.");
      return;
    }

    if (!debtAmount || Number(debtAmount) <= 0) {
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
        amount: Number(debtAmount),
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
    const value = Number(paymentAmount);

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

  if (authChecking) {
    return (
      <main style={{
        ...styles.page,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

  const summaryCard = (label, value, color = GOLD) => (
    <div style={{
      background: "#211d13",
      border: "1px solid #574827",
      padding: 15,
      borderRadius: 12,
      marginBottom: 10,
    }}>
      <div style={{ color: "#c7b77e", fontSize: 14 }}>{label}</div>
      <h2 style={{ color, margin: "8px 0 0", fontSize: 21 }}>
        {money(value)}
      </h2>
    </div>
  );

  return (
    <main dir="rtl" style={styles.page}>
      <div style={styles.container}>

        <a
          href="/"
          style={{
            display: "inline-block",
            color: GOLD,
            textDecoration: "none",
            fontWeight: "bold",
            marginBottom: 15,
          }}
        >
          ← گەڕانەوە بۆ سەرەتا
        </a>

        <header style={styles.header}>
          <div style={{ fontSize: 28, marginBottom: 9 }}>💰</div>
          <h1 style={styles.title}>ژمێریاری هۆشەنگ مارکێت</h1>
          <p style={styles.subtitle}>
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
            style={{ ...styles.button, width: "100%", marginBottom: 14 }}
          >
            ← گەڕانەوە بۆ بەشی ژمێریاری
          </button>
        )}

        {error && (
          <div style={{
            ...styles.card,
            color: "#ff9999",
            borderColor: "#883b3b",
          }}>
            {error}
          </div>
        )}

        {debtError && (
          <div style={{
            ...styles.card,
            color: "#ff9999",
            borderColor: "#883b3b",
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
                ...styles.card,
                width: "100%",
                textAlign: "right",
                cursor: "pointer",
                color: "white",
                display: "block",
                borderRight: `5px solid ${GOLD}`,
              }}
            >
              <div style={{ fontSize: 27, marginBottom: 10 }}>💵</div>
              <strong style={{ color: GOLD, fontSize: 18 }}>
                بەڕێوەبردنی فرۆش و خەرجییەکان
              </strong>
              <p style={styles.muted}>
                تۆمارکردن، مێژوو و کۆی فرۆش و خەرجی
              </p>
              <span style={{ color: GOLD }}>کردنەوە ←</span>
            </button>

            <button
              type="button"
              onClick={() => setSection("debts")}
              style={{
                ...styles.card,
                width: "100%",
                textAlign: "right",
                cursor: "pointer",
                color: "white",
                display: "block",
                borderRight: "5px solid #d18baf",
              }}
            >
              <div style={{ fontSize: 27, marginBottom: 10 }}>📒</div>
              <strong style={{ color: "#e6a8ca", fontSize: 18 }}>
                تۆماری قەرزی کۆمپانیا دابینکەرەکان
              </strong>
              <p style={styles.muted}>
                قەرز، پارەدان، ماوەی قەرز و بەڵگەنامەکان
              </p>
              <span style={{ color: "#e6a8ca" }}>کردنەوە ←</span>
            </button>
          </>
        )}

        {section === "finance" && (
          <>
            <section style={styles.card}>
              <h3 style={styles.heading}>
                {editingId ? "✏️ دەستکاریکردنی تۆمار" : "➕ تۆمارکردنی نوێ"}
              </h3>

              <form onSubmit={saveEntry}>
                <label style={styles.label}>جۆری تۆمار</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={styles.input}
                >
                  <option value="sale">فرۆش</option>
                  <option value="expense">خەرجی</option>
                </select>

                <label style={styles.label}>بڕی پارە (دینار)</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="بڕی پارە بنووسە"
                  required
                  style={styles.input}
                />

                <label style={styles.label}>بەروار</label>
                <input
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  required
                  style={styles.input}
                />

                <label style={styles.label}>تێبینی (ئارەزوومەندانە)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="تێبینییەک بنووسە..."
                  rows={3}
                  style={{ ...styles.input, resize: "vertical" }}
                />

                <button
                  type="submit"
                  disabled={saving}
                  style={{ ...styles.primary, opacity: saving ? 0.6 : 1 }}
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
                    style={{ ...styles.button, width: "100%", marginTop: 8 }}
                  >
                    هەڵوەشاندنەوەی دەستکاری
                  </button>
                )}
              </form>
            </section>

            <section style={styles.card}>
              <h3 style={styles.heading}>📊 کۆی فرۆش و خەرجی</h3>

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
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => choosePeriod(value)}
                    style={{
                      ...styles.button,
                      background: period === value ? GOLD : "#252525",
                      color: period === value ? "#111" : GOLD,
                    }}
                  >
                    {label}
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
                    <label style={styles.label}>لە بەرواری</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                  <div>
                    <label style={styles.label}>تا بەرواری</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      style={styles.input}
                    />
                  </div>
                </div>
              )}

              {startDate > endDate && (
                <p style={{ color: "#ff8888" }}>
                  بەرواری دەستپێک نابێت لە بەرواری کۆتایی دواتر بێت.
                </p>
              )}

              {summaryCard("کۆی فرۆش", sales, "#80d99a")}
              {summaryCard("کۆی خەرجی", expenses, "#ffad70")}
              {summaryCard("جیاوازی فرۆش و خەرجی", difference, GOLD)}

              <p style={styles.muted}>
                ئەم ژمارانە تەنها لەسەر بنەمای ئەو تۆمارانەن کە داخڵت کردوون؛
                جیاوازییەکە قازانجی ڕاستەقینە نییە.
              </p>
            </section>

            <section style={styles.card}>
              <h3 style={styles.heading}>📅 کۆی ڕۆژانە</h3>

              {dailyTotals.length === 0 ? (
                <p style={styles.muted}>هیچ تۆمارێک لەم ماوەیەدا نییە.</p>
              ) : (
                dailyTotals.map((day) => (
                  <div
                    key={day.date}
                    style={{
                      borderBottom: "1px solid #393329",
                      padding: "12px 0",
                    }}
                  >
                    <strong style={{ color: GOLD }}>{day.date}</strong>
                    <p style={{ color: "#80d99a" }}>
                      فرۆش: {money(day.sales)}
                    </p>
                    <p style={{ color: "#ffad70" }}>
                      خەرجی: {money(day.expenses)}
                    </p>
                    <p style={{ color: GOLD }}>
                      جیاوازی: {money(day.sales - day.expenses)}
                    </p>
                  </div>
                ))
              )}
            </section>

            <section style={styles.card}>
              <h3 style={styles.heading}>📋 مێژووی تۆمارەکان</h3>

              {loading ? (
                <p style={styles.muted}>چاوەڕێ بکە...</p>
              ) : entries.length === 0 ? (
                <p style={styles.muted}>هێشتا هیچ تۆمارێک نییە.</p>
              ) : (
                entries.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      borderBottom: "1px solid #393329",
                      padding: "13px 0",
                    }}
                  >
                    <strong style={{
                      color: item.entry_type === "sale" ? "#80d99a" : "#ffad70",
                    }}>
                      {item.entry_type === "sale" ? "فرۆش" : "خەرجی"}
                    </strong>

                    <h3 style={{ color: GOLD, margin: "7px 0" }}>
                      {money(item.amount)}
                    </h3>

                    <div style={styles.muted}>{item.entry_date}</div>

                    {item.notes && (
                      <p style={{ color: "#ddd" }}>{item.notes}</p>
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
                        style={styles.button}
                      >
                        ✏️ دەستکاری
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteEntry(item.id)}
                        style={{
                          ...styles.button,
                          color: "#ff9999",
                          borderColor: "#773737",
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
              style={styles.primary}
            >
              نوێکردنەوەی زانیارییەکان
            </button>
          </>
        )}

        {section === "debts" && (
          <>
            <section style={styles.card}>
              <h3 style={styles.heading}>➕ تۆمارکردنی قەرزی نوێ</h3>

              <form onSubmit={saveDebt}>
                <label style={styles.label}>کۆمپانیا / دابینکەر</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  required
                  style={styles.input}
                >
                  <option value="">دابینکەر هەڵبژێرە</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>

                {suppliers.length === 0 && !debtLoading && (
                  <p style={{ color: "#ff9999", fontSize: 13 }}>
                    هیچ دابینکەرێک تۆمار نەکراوە. سەرەتا دابینکەر زیاد بکە.
                  </p>
                )}

                <label style={styles.label}>بڕی قەرز (دینار)</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={debtAmount}
                  onChange={(e) => setDebtAmount(e.target.value)}
                  placeholder="بڕی قەرز بنووسە"
                  style={styles.input}
                />

                <label style={styles.label}>بەرواری قەرز</label>
                <input
                  type="date"
                  required
                  value={debtDate}
                  onChange={(e) => setDebtDate(e.target.value)}
                  style={styles.input}
                />

                <label style={styles.label}>تێبینی</label>
                <textarea
                  value={debtNotes}
                  onChange={(e) => setDebtNotes(e.target.value)}
                  placeholder="ژمارەی پسووڵە یان وردەکاری..."
                  rows={2}
                  style={styles.input}
                />

                <label style={styles.label}>
                  وێنەی پسووڵە یان بەڵگەی قەرز
                </label>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                  style={styles.input}
                />

                {receipt && (
                  <p style={{ color: "#80d99a", fontSize: 13 }}>
                    وێنە هەڵبژێردرا: {receipt.name}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={debtSaving || suppliers.length === 0}
                  style={{
                    ...styles.primary,
                    opacity: debtSaving ? 0.6 : 1,
                  }}
                >
                  {debtSaving ? "تکایە چاوەڕێ بکە..." : "تۆمارکردنی قەرز"}
                </button>
              </form>
            </section>

            <section style={styles.card}>
              <h3 style={styles.heading}>📊 پوختەی قەرزەکان</h3>

              {summaryCard(
                "کۆی قەرزی سەرەتایی",
                debts.reduce((s, d) => s + Number(d.amount), 0)
              )}

              {summaryCard(
                "کۆی پارەی دراو",
                payments.reduce((s, p) => s + Number(p.amount), 0),
                "#80d99a"
              )}

              {summaryCard(
                "کۆی قەرزی ماوە",
                debts.reduce((s, d) => s + getRemaining(d), 0),
                "#ffad70"
              )}
            </section>

            <section style={styles.card}>
              <h3 style={styles.heading}>📚 مێژووی قەرزەکان</h3>

              {debtLoading ? (
                <p style={styles.muted}>چاوەڕێ بکە...</p>
              ) : debts.length === 0 ? (
                <p style={styles.muted}>هێشتا هیچ قەرزێک تۆمار نەکراوە.</p>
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
                        borderBottom: "1px solid #393329",
                        padding: "15px 0",
                      }}
                    >
                      <strong style={{ color: GOLD, fontSize: 17 }}>
                        {getSupplierName(debt.supplier_id)}
                      </strong>

                      <p style={styles.muted}>
                        بەرواری قەرز: {debt.debt_date}
                      </p>

                      <p style={{ color: "#a8c7ff" }}>
                        قەرزی سەرەتایی: {money(debt.amount)}
                      </p>

                      <p style={{ color: "#80d99a" }}>
                        پارەی دراو: {money(paid)}
                      </p>

                      <div style={{
                        background: "#211d13",
                        border: "1px solid #574827",
                        padding: 12,
                        borderRadius: 9,
                        color: remaining > 0 ? "#ffad70" : "#80d99a",
                      }}>
                        <strong>
                          {remaining > 0 ? "قەرزی ماوە: " : "قەرز تەواو دراوە: "}
                          {money(remaining)}
                        </strong>
                      </div>

                      {debt.notes && (
                        <p style={{ color: "#ddd", fontSize: 13 }}>
                          {debt.notes}
                        </p>
                      )}

                      {debt.receipt_path && (
                        <button
                          type="button"
                          onClick={() => viewReceipt(debt.receipt_path)}
                          style={{
                            ...styles.button,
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
                          style={styles.primary}
                        >
                          تۆمارکردنی پارەدان
                        </button>
                      )}

                      {debtPayments.length > 0 && (
                        <details style={{ marginTop: 12 }}>
                          <summary style={{
                            color: GOLD,
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}>
                            مێژووی پارەدان ({debtPayments.length})
                          </summary>

                          {debtPayments.map((payment) => (
                            <div
                              key={payment.id}
                              style={{
                                background: "#211d13",
                                padding: 11,
                                borderRadius: 9,
                                marginTop: 8,
                              }}
                            >
                              <strong style={{ color: "#80d99a" }}>
                                {money(payment.amount)}
                              </strong>

                              <div style={styles.muted}>
                                بەروار: {payment.payment_date}
                              </div>

                              {payment.notes && (
                                <p style={{ color: "#ddd", fontSize: 13 }}>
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
              style={styles.primary}
            >
              نوێکردنەوەی زانیارییەکان
            </button>
          </>
        )}

        {selectedDebt && (
          <div style={{
            position: "fixed",
            inset: 0,
            background: "#000000dd",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 15,
          }}>
            <section style={{
              ...styles.card,
              width: "100%",
              maxWidth: 450,
              maxHeight: "90vh",
              overflowY: "auto",
              margin: 0,
            }}>
              <h3 style={styles.heading}>تۆمارکردنی پارەدانی قەرز</h3>

              <p>
                دابینکەر:{" "}
                <strong style={{ color: GOLD }}>
                  {getSupplierName(selectedDebt.supplier_id)}
                </strong>
              </p>

              <p style={{ color: "#ffad70" }}>
                قەرزی ماوە: {money(getRemaining(selectedDebt))}
              </p>

              <form onSubmit={savePayment}>
                <label style={styles.label}>بڕی پارەدان (دینار)</label>
                <input
                  type="number"
                  min="1"
                  max={getRemaining(selectedDebt)}
                  step="any"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  style={styles.input}
                />

                <label style={styles.label}>بەرواری پارەدان</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  style={styles.input}
                />

                <label style={styles.label}>تێبینی</label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  rows={2}
                  placeholder="تێبینییەک بنووسە..."
                  style={styles.input}
                />

                <button
                  type="submit"
                  disabled={paymentSaving}
                  style={{
                    ...styles.primary,
                    opacity: paymentSaving ? 0.6 : 1,
                  }}
                >
                  {paymentSaving ? "چاوەڕێ بکە..." : "پاشەکەوتکردنی پارەدان"}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDebt(null)}
                  style={{ ...styles.button, width: "100%", marginTop: 8 }}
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
                style={{ ...styles.button, marginBottom: 10 }}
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
            background: "#211b0d",
            border: "1px solid #806b32",
            color: GOLD,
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
