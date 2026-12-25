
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

const money = (value) =>
  Number(value || 0).toLocaleString("en-US") + " د.ع";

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

  // پاراستنی پەڕە بە سیستەمی Login
  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/login");
      } else {
        setAuthChecking(false);
      }
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "SIGNED_OUT" || !session) {
        router.replace("/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const cardStyle = {
    background: "white",
    borderRadius: 14,
    padding: 15,
    marginBottom: 14,
    boxShadow: "0 2px 8px #0000000d",
  };

  const inputStyle = {
    width: "100%",
    padding: 12,
    border: "1px solid #d1d5db",
    borderRadius: 9,
    fontSize: 16,
    marginTop: 6,
    boxSizing: "border-box",
    background: "white",
  };

  const buttonStyle = {
    border: "none",
    borderRadius: 9,
    padding: "11px 15px",
    fontSize: 14,
    cursor: "pointer",
    fontWeight: "bold",
  };

  const greenButton = {
    ...buttonStyle,
    background: "#166534",
    color: "white",
  };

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

  useEffect(() => {
    if (!authChecking) loadEntries();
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

    let result;

    if (editingId) {
      result = await supabase
        .from("daily_finances")
        .update(record)
        .eq("id", editingId)
        .eq("store_id", STORE_ID);
    } else {
      result = await supabase
        .from("daily_finances")
        .insert(record);
    }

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
      setDebtError("هەڵە لە وەرگرتنی دابینکەرەکان: " + supplierResult.error.message);
    } else {
      setSuppliers(supplierResult.data || []);
    }

    if (debtResult.error) {
      setDebtError("هەڵە لە وەرگرتنی قەرزەکان: " + debtResult.error.message);
    } else {
      setDebts(debtResult.data || []);
    }

    if (paymentResult.error) {
      setDebtError("هەڵە لە وەرگرتنی پارەدانەکان: " + paymentResult.error.message);
    } else {
      setPayments(paymentResult.data || []);
    }

    setDebtLoading(false);
  }

  useEffect(() => {
    if (!authChecking) loadDebts();
  }, [authChecking]);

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

  // تا دڵنیابوون لە Login هیچ داتایەک پیشان نادرێت
  if (authChecking) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        direction: "rtl",
        fontFamily: "Arial",
        background: "#f1f5f9",
      }}>
        <h3>تکایە چاوەڕێ بکە...</h3>
      </main>
    );
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      padding: 15,
      direction: "rtl",
      fontFamily: "Arial",
      color: "#1f2937",
    }}>

      <header style={{
        background: "#14532d",
        color: "white",
        padding: 20,
        borderRadius: 14,
        marginBottom: 18,
        boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
      }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 21 }}>
          ژمێریاری هۆشەنگ مارکێت
        </h2>
        <p style={{ margin: 0, fontSize: 14, color: "#DCFCE7" }}>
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
          style={{
            ...buttonStyle,
            background: "#e5e7eb",
            color: "#111827",
            width: "100%",
            marginBottom: 14,
          }}
        >
          ← گەڕانەوە بۆ بەشی ژمێریاری
        </button>
      )}

      {error && (
        <div style={{
          ...cardStyle,
          color: "#b91c1c",
          background: "#fee2e2",
        }}>
          {error}
        </div>
      )}

      {debtError && (
        <div style={{
          ...cardStyle,
          color: "#b91c1c",
          background: "#fee2e2",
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
              ...buttonStyle,
              width: "100%",
              padding: 20,
              marginBottom: 13,
              background: "#1e40af",
              color: "white",
              fontSize: 17,
              textAlign: "right",
            }}
          >
            <div>بەڕێوەبردنی فرۆش و خەرجییەکان</div>
            <div style={{ fontSize: 12, fontWeight: "normal", marginTop: 7 }}>
              تۆمارکردن و مێژوو و کۆی فرۆش و خەرجی
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSection("debts")}
            style={{
              ...buttonStyle,
              width: "100%",
              padding: 20,
              marginBottom: 13,
              background: "#be185d",
              color: "white",
              fontSize: 17,
              textAlign: "right",
            }}
          >
            <div>تۆماری قەرزی کۆمپانیا دابینکەرەکان</div>
            <div style={{ fontSize: 12, fontWeight: "normal", marginTop: 7 }}>
              قەرز، پارەدان، ماوەی قەرز و بەڵگەنامەکان
            </div>
          </button>
        </>
      )}

      {section === "finance" && (
        <>
          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>
              {editingId ? "دەستکاریکردنی تۆمار" : "تۆمارکردنی نوێ"}
            </h3>

            <form onSubmit={saveEntry}>
              <label>جۆری تۆمار</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={inputStyle}
              >
                <option value="sale">فرۆش</option>
                <option value="expense">خەرجی</option>
              </select>

              <label style={{ display: "block", marginTop: 14 }}>
                بڕی پارە (دینار)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="بڕی پارە بنووسە"
                required
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 14 }}>
                بەروار
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 14 }}>
                تێبینی (ئارەزوومەندانە)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="تێبینییەک بنووسە..."
                rows={2}
                style={inputStyle}
              />

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...greenButton,
                  width: "100%",
                  marginTop: 15,
                  opacity: saving ? 0.6 : 1,
                }}
              >
                {saving ? "چاوەڕێ بکە..." : editingId ? "پاشەکەوتی گۆڕانکاری" : "تۆمارکردن"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  style={{
                    ...buttonStyle,
                    width: "100%",
                    marginTop: 8,
                    background: "#e5e7eb",
                    color: "#111827",
                  }}
                >
                  هەڵوەشاندنەوەی دەستکاری
                </button>
              )}
            </form>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>کۆی فرۆش و خەرجی</h3>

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
                    ...buttonStyle,
                    background: period === value ? "#166534" : "#e5e7eb",
                    color: period === value ? "white" : "#111827",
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
                gap: 10,
                marginBottom: 15,
              }}>
                <div>
                  <label>لە بەرواری</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label>تا بەرواری</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>
            )}

            {startDate > endDate && (
              <p style={{ color: "#b91c1c" }}>
                بەرواری دەستپێک نابێت لە بەرواری کۆتایی دواتر بێت.
              </p>
            )}

            <div style={{
              background: "#f0fdf4",
              padding: 13,
              borderRadius: 10,
              marginBottom: 10,
            }}>
              <div style={{ color: "#166534" }}>کۆی فرۆش</div>
              <h2 style={{ margin: "5px 0" }}>{money(sales)}</h2>
            </div>

            <div style={{
              background: "#fff7ed",
              padding: 13,
              borderRadius: 10,
              marginBottom: 10,
            }}>
              <div style={{ color: "#c2410c" }}>کۆی خەرجی</div>
              <h2 style={{ margin: "5px 0" }}>{money(expenses)}</h2>
            </div>

            <div style={{
              background: "#eff6ff",
              padding: 13,
              borderRadius: 10,
            }}>
              <div style={{ color: "#1d4ed8" }}>
                جیاوازی فرۆش و خەرجی
              </div>
              <h2 style={{ margin: "5px 0" }}>{money(difference)}</h2>
            </div>

            <p style={{ fontSize: 12, color: "#64748b", marginBottom: 0 }}>
              ئەم ژمارانە تەنها لەسەر بنەمای ئەو تۆمارانەن کە داخڵت کردوون؛
              جیاوازییەکە قازانجی ڕاستەقینە نییە.
            </p>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>کۆی ڕۆژانە</h3>

            {dailyTotals.length === 0 ? (
              <p style={{ color: "#64748b" }}>هیچ تۆمارێک لەم ماوەیەدا نییە.</p>
            ) : (
              dailyTotals.map((day) => (
                <div
                  key={day.date}
                  style={{
                    borderBottom: "1px solid #e5e7eb",
                    padding: "10px 0",
                  }}
                >
                  <strong>{day.date}</strong>
                  <p style={{ margin: "6px 0", color: "#166534" }}>
                    فرۆش: {money(day.sales)}
                  </p>
                  <p style={{ margin: "6px 0", color: "#c2410c" }}>
                    خەرجی: {money(day.expenses)}
                  </p>
                  <p style={{ margin: "6px 0", color: "#1d4ed8" }}>
                    جیاوازی: {money(day.sales - day.expenses)}
                  </p>
                </div>
              ))
            )}
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>مێژووی تۆمارەکان</h3>

            {loading ? (
              <p>چاوەڕێ بکە...</p>
            ) : entries.length === 0 ? (
              <p style={{ color: "#64748b" }}>هێشتا هیچ تۆمارێک نییە.</p>
            ) : (
              entries.map((item) => (
                <div
                  key={item.id}
                  style={{
                    borderBottom: "1px solid #e5e7eb",
                    padding: "12px 0",
                  }}
                >
                  <strong style={{
                    color: item.entry_type === "sale" ? "#166534" : "#c2410c",
                  }}>
                    {item.entry_type === "sale" ? "فرۆش" : "خەرجی"}
                  </strong>

                  <h3 style={{ margin: "5px 0" }}>
                    {money(item.amount)}
                  </h3>

                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    {item.entry_date}
                  </div>

                  {item.notes && (
                    <p style={{ margin: "6px 0" }}>{item.notes}</p>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 9 }}>
                    <button
                      type="button"
                      onClick={() => editEntry(item)}
                      style={{
                        ...buttonStyle,
                        background: "#dbeafe",
                        color: "#1d4ed8",
                      }}
                    >
                      دەستکاری
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteEntry(item.id)}
                      style={{
                        ...buttonStyle,
                        background: "#fee2e2",
                        color: "#b91c1c",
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
            style={{
              ...greenButton,
              width: "100%",
              marginBottom: 25,
            }}
          >
            نوێکردنەوەی زانیارییەکان
          </button>
        </>
      )}

      {section === "debts" && (
        <>
          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>تۆمارکردنی قەرزی نوێ</h3>

            <form onSubmit={saveDebt}>
              <label>کۆمپانیا / دابینکەر</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                required
                style={inputStyle}
              >
                <option value="">دابینکەر هەڵبژێرە</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>

              {suppliers.length === 0 && !debtLoading && (
                <p style={{ color: "#b91c1c", fontSize: 13 }}>
                  هیچ دابینکەرێک تۆمار نەکراوە. سەرەتا دابینکەر زیاد بکە.
                </p>
              )}

              <label style={{ display: "block", marginTop: 14 }}>
                بڕی قەرز (دینار)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={debtAmount}
                onChange={(e) => setDebtAmount(e.target.value)}
                placeholder="بڕی قەرز بنووسە"
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 14 }}>
                بەرواری قەرز
              </label>
              <input
                type="date"
                required
                value={debtDate}
                onChange={(e) => setDebtDate(e.target.value)}
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 14 }}>
                تێبینی
              </label>
              <textarea
                value={debtNotes}
                onChange={(e) => setDebtNotes(e.target.value)}
                placeholder="ژمارەی پسوڵە یان وردەکاری..."
                rows={2}
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 14 }}>
                وێنەی پسوڵە یان بەڵگەی قەرز
              </label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                style={inputStyle}
              />

              {receipt && (
                <p style={{ fontSize: 13, color: "#166534" }}>
                  وێنە هەڵبژێردرا: {receipt.name}
                </p>
              )}

              <button
                type="submit"
                disabled={debtSaving || suppliers.length === 0}
                style={{
                  ...greenButton,
                  width: "100%",
                  marginTop: 15,
                  opacity: debtSaving ? 0.6 : 1,
                }}
              >
                {debtSaving ? "تکایە چاوەڕێ بکە..." : "تۆمارکردنی قەرز"}
              </button>
            </form>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>پوختەی قەرزەکان</h3>

            <div style={{
              background: "#eff6ff",
              padding: 13,
              borderRadius: 10,
              marginBottom: 10,
            }}>
              <div>کۆی قەرزی سەرەتایی</div>
              <h2 style={{ margin: "5px 0" }}>
                {money(debts.reduce((s, d) => s + Number(d.amount), 0))}
              </h2>
            </div>

            <div style={{
              background: "#f0fdf4",
              padding: 13,
              borderRadius: 10,
              marginBottom: 10,
            }}>
              <div>کۆی پارەی دراو</div>
              <h2 style={{ margin: "5px 0" }}>
                {money(payments.reduce((s, p) => s + Number(p.amount), 0))}
              </h2>
            </div>

            <div style={{
              background: "#fff7ed",
              padding: 13,
              borderRadius: 10,
            }}>
              <div>کۆی قەرزی ماوە</div>
              <h2 style={{ margin: "5px 0" }}>
                {money(debts.reduce((s, d) => s + getRemaining(d), 0))}
              </h2>
            </div>
          </section>

          <section style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>مێژووی قەرزەکان</h3>

            {debtLoading ? (
              <p>چاوەڕێ بکە...</p>
            ) : debts.length === 0 ? (
              <p style={{ color: "#64748b" }}>هێشتا هیچ قەرزێک تۆمار نەکراوە.</p>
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
                      borderBottom: "1px solid #e5e7eb",
                      padding: "14px 0",
                    }}
                  >
                    <strong style={{ fontSize: 17 }}>
                      {getSupplierName(debt.supplier_id)}
                    </strong>

                    <p style={{ fontSize: 13, color: "#64748b" }}>
                      بەرواری قەرز: {debt.debt_date}
                    </p>

                    <p style={{ margin: "6px 0", color: "#1d4ed8" }}>
                      قەرزی سەرەتایی: {money(debt.amount)}
                    </p>

                    <p style={{ margin: "6px 0", color: "#166534" }}>
                      پارەی دراو: {money(paid)}
                    </p>

                    <div style={{
                      background: remaining > 0 ? "#fff7ed" : "#f0fdf4",
                      padding: 10,
                      borderRadius: 8,
                      marginTop: 8,
                    }}>
                      <strong>
                        {remaining > 0 ? "قەرزی ماوە: " : "قەرز تەواو دراوە: "}
                        {money(remaining)}
                      </strong>
                    </div>

                    {debt.notes && (
                      <p style={{ fontSize: 13 }}>{debt.notes}</p>
                    )}

                    {debt.receipt_path && (
                      <button
                        type="button"
                        onClick={() => viewReceipt(debt.receipt_path)}
                        style={{
                          ...buttonStyle,
                          background: "#dbeafe",
                          color: "#1d4ed8",
                          marginTop: 9,
                          width: "100%",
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
                        style={{
                          ...greenButton,
                          width: "100%",
                          marginTop: 9,
                        }}
                      >
                        تۆمارکردنی پارەدان
                      </button>
                    )}

                    {debtPayments.length > 0 && (
                      <details style={{ marginTop: 12 }}>
                        <summary style={{
                          cursor: "pointer",
                          fontWeight: "bold",
                        }}>
                          مێژووی پارەدان ({debtPayments.length})
                        </summary>

                        {debtPayments.map((payment) => (
                          <div
                            key={payment.id}
                            style={{
                              background: "#f8fafc",
                              padding: 10,
                              borderRadius: 8,
                              marginTop: 8,
                            }}
                          >
                            <strong style={{ color: "#166534" }}>
                              {money(payment.amount)}
                            </strong>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              بەروار: {payment.payment_date}
                            </div>
                            {payment.notes && (
                              <p style={{ fontSize: 13, marginBottom: 0 }}>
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
            style={{
              ...greenButton,
              width: "100%",
              marginBottom: 25,
            }}
          >
            نوێکردنەوەی زانیارییەکان
          </button>
        </>
      )}

      {selectedDebt && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "#00000088",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 15,
        }}>
          <section style={{
            background: "white",
            borderRadius: 14,
            padding: 18,
            width: "100%",
            maxWidth: 450,
            maxHeight: "90vh",
            overflowY: "auto",
          }}>
            <h3 style={{ marginTop: 0 }}>تۆمارکردنی پارەدانی قەرز</h3>

            <p>
              دابینکەر: <strong>{getSupplierName(selectedDebt.supplier_id)}</strong>
            </p>

            <p style={{ color: "#c2410c" }}>
              قەرزی ماوە: <strong>{money(getRemaining(selectedDebt))}</strong>
            </p>

            <form onSubmit={savePayment}>
              <label>بڕی پارەدان (دینار)</label>
              <input
                type="number"
                min="1"
                max={getRemaining(selectedDebt)}
                step="any"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 12 }}>
                بەرواری پارەدان
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                style={inputStyle}
              />

              <label style={{ display: "block", marginTop: 12 }}>
                تێبینی
              </label>
              <textarea
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                rows={2}
                placeholder="تێبینییەک بنووسە..."
                style={inputStyle}
              />

              <button
                type="submit"
                disabled={paymentSaving}
                style={{
                  ...greenButton,
                  width: "100%",
                  marginTop: 14,
                }}
              >
                {paymentSaving ? "چاوەڕێ بکە..." : "پاشەکەوتکردنی پارەدان"}
              </button>

              <button
                type="button"
                onClick={() => setSelectedDebt(null)}
                style={{
                  ...buttonStyle,
                  width: "100%",
                  marginTop: 8,
                  background: "#e5e7eb",
                }}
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
            background: "#000000dd",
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
              style={{
                ...buttonStyle,
                background: "white",
                marginBottom: 10,
              }}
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
          background: "#14532d",
          color: "white",
          padding: 14,
          borderRadius: 10,
          textAlign: "center",
          zIndex: 1200,
        }}>
          چاوەڕێ بکە، وێنەکە دەکرێتەوە...
        </div>
      )}
    </main>
  );
}
