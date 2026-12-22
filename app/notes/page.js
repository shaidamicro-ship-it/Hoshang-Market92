

"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [content, setContent] = useState("");
  const [reminder, setReminder] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadNotes() {
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("store_id", STORE_ID)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("هەڵە لە هێنانی تێبینییەکان: " + error.message);
    } else {
      setNotes(data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadNotes();
  }, []);

  function resetForm() {
    setContent("");
    setReminder("");
    setEditingId(null);
  }

  async function saveNote() {
    if (!content.trim()) {
      setMessage("تکایە تێبینییەک بنووسە.");
      return;
    }

    setMessage("");

    const values = {
      content: content.trim(),
      reminder_at: reminder ? new Date(reminder).toISOString() : null,
      updated_at: new Date().toISOString(),
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("notes")
        .update(values)
        .eq("id", editingId)
        .eq("store_id", STORE_ID);
    } else {
      result = await supabase
        .from("notes")
        .insert([{ ...values, store_id: STORE_ID }]);
    }

    if (result.error) {
      setMessage("هەڵە: " + result.error.message);
      return;
    }

    resetForm();
    setMessage("تێبینییەکە پاشەکەوت کرا.");
    loadNotes();
  }

  function editNote(note) {
    setEditingId(note.id);
    setContent(note.content);
    setReminder(
      note.reminder_at
        ? new Date(note.reminder_at).toISOString().slice(0, 16)
        : ""
    );
    setMessage("");
  }

  async function deleteNote(id) {
    if (!confirm("دڵنیایت لە سڕینەوەی ئەم تێبینییە؟")) return;

    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە: " + error.message);
      return;
    }

    if (editingId === id) resetForm();
    setMessage("تێبینییەکە سڕایەوە.");
    loadNotes();
  }

  async function toggleCompleted(note) {
    const { error } = await supabase
      .from("notes")
      .update({
        is_completed: !note.is_completed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", note.id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە: " + error.message);
      return;
    }

    loadNotes();
  }

  return (
    <main dir="rtl" style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      padding: "20px",
      fontFamily: "Arial"
    }}>
      <div style={{ maxWidth: "700px", margin: "auto" }}>
        <a href="/" style={{
          color: "#166534",
          textDecoration: "none",
          fontWeight: "bold"
        }}>← گەڕانەوە بۆ سەرەتا</a>

        <h1 style={{ color: "#14532d", marginTop: "25px" }}>
          📝 بەشی تێبینی
        </h1>

        <section style={{
          background: "white",
          padding: "18px",
          borderRadius: "14px",
          marginTop: "20px",
          boxShadow: "0 2px 8px #00000010"
        }}>
          <h3>{editingId ? "دەستکاریکردنی تێبینی" : "زیادکردنی تێبینی نوێ"}</h3>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="تێبینییەکەت لێرە بنووسە..."
            rows={5}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "9px",
              border: "1px solid #cbd5e1",
              fontSize: "16px",
              boxSizing: "border-box",
              direction: "rtl"
            }}
          />

          <label style={{ display: "block", margin: "14px 0 7px" }}>
            کاتی بیرخستنەوە (ئارەزوومەندانە)
          </label>

          <input
            type="datetime-local"
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "9px",
              border: "1px solid #cbd5e1",
              boxSizing: "border-box"
            }}
          />

          <button onClick={saveNote} style={{
            width: "100%",
            marginTop: "15px",
            padding: "13px",
            background: "#166534",
            color: "white",
            border: "none",
            borderRadius: "9px",
            fontSize: "16px",
            fontWeight: "bold"
          }}>
            {editingId ? "پاشەکەوتکردنی گۆڕانکاری" : "زیادکردنی تێبینی"}
          </button>

          {editingId && (
            <button onClick={resetForm} style={{
              width: "100%",
              marginTop: "8px",
              padding: "11px",
              border: "1px solid #cbd5e1",
              borderRadius: "9px",
              background: "white"
            }}>
              هەڵوەشاندنەوە
            </button>
          )}
        </section>

        {message && (
          <p style={{
            background: "white",
            padding: "12px",
            borderRadius: "8px",
            color: "#166534"
          }}>{message}</p>
        )}

        <h2 style={{ color: "#14532d", marginTop: "25px" }}>
          تێبینییەکان
        </h2>

        {loading ? (
          <p>چاوەڕێ بکە...</p>
        ) : notes.length === 0 ? (
          <p>هێشتا هیچ تێبینییەک نییە.</p>
        ) : (
          notes.map((note) => (
            <article key={note.id} style={{
              background: "white",
              padding: "16px",
              borderRadius: "12px",
              marginBottom: "12px",
              borderRight: note.is_completed
                ? "5px solid #94a3b8"
                : "5px solid #16a34a"
            }}>
              <p style={{
                whiteSpace: "pre-wrap",
                textDecoration: note.is_completed ? "line-through" : "none",
                color: note.is_completed ? "#94a3b8" : "#1e293b"
              }}>{note.content}</p>

              {note.reminder_at && (
                <p style={{ color: "#64748b", fontSize: "13px" }}>
                  🔔 بیرخستنەوە: {new Date(note.reminder_at).toLocaleString("ku-IQ")}
                </p>
              )}

              <button onClick={() => toggleCompleted(note)} style={{
                padding: "8px 12px",
                border: "none",
                borderRadius: "7px",
                background: "#dcfce7",
                marginLeft: "7px"
              }}>
                {note.is_completed ? "نەکراوە" : "تەواو بوو"}
              </button>

              <button onClick={() => editNote(note)} style={{
                padding: "8px 12px",
                border: "none",
                borderRadius: "7px",
                background: "#dbeafe",
                marginLeft: "7px"
              }}>دەستکاری</button>

              <button onClick={() => deleteNote(note.id)} style={{
                padding: "8px 12px",
                border: "none",
                borderRadius: "7px",
                background: "#fee2e2"
              }}>سڕینەوە</button>
            </article>
          ))
        )}
      </div>
    </main>
  );
}
