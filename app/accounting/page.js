
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const money = (value) =>
  Number(value || 0).toLocaleString("en-US") + " د.ع";

export default function AccountingPage() {
  const today = localDate();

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
    loadEntries();
  }, []);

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

  const filtered = entries.filter((item) => {
    return item.entry_date >= startDate && item.entry_date <= endDate;
  });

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
      }}>
        <h2 style={{ margin: 0 }}>ژمێریاری هۆشەنگ مارکێت</h2>
        <p style={{ marginBottom: 0, opacity: 0.9 }}>
          بەڕێوەبردنی فرۆش و خەرجییەکان
        </p>
      </header>

      {error && (
        <div style={{
          ...cardStyle,
          color: "#b91c1c",
          background: "#fee2e2",
        }}>
          {error}
        </div>
      )}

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
              ...buttonStyle,
              width: "100%",
              marginTop: 15,
              background: "#166534",
              color: "white",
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
          ...buttonStyle,
          width: "100%",
          background: "#14532d",
          color: "white",
          marginBottom: 25,
        }}
      >
        نوێکردنەوەی زانیارییەکان
      </button>
    </main>
  );
}

