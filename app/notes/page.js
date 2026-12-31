
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((char) => char.charCodeAt(0))
  );
}

export default function NotesPage() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [notes, setNotes] = useState([]);
  const [content, setContent] = useState("");
  const [reminder, setReminder] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now());
  const [pushLoading, setPushLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("hoshang-theme") || "light";
    setTheme(savedTheme);
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  }, []);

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
    if (authChecking) return;

    loadNotes();

    const refresh = setInterval(() => {
      setNow(Date.now());
      loadNotes();
    }, 30000);

    return () => clearInterval(refresh);
  }, [authChecking]);

  function resetForm() {
    setContent("");
    setReminder("");
    setEditingId(null);
  }

  async function enableNotifications() {
    try {
      setPushLoading(true);
      setMessage("");

      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        throw new Error(
          "ئەم وێبگەڕە پشتگیری ئاگادارکردنەوەی مۆبایل ناکات."
        );
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("VAPID Public Key نەدۆزرایەوە.");
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error("ڕێگەپێدانی ئاگادارکردنەوە نەدرا.");
      }

      const registration =
        await navigator.serviceWorker.register("/sw.js");

      await registration.ready;

      let subscription =
        await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const { error } = await supabase
        .from("push_subscriptions")
        .insert([
          {
            store_id: STORE_ID,
            subscription: subscription.toJSON(),
          },
        ]);

      if (error && error.code !== "23505") {
        throw error;
      }

      setMessage("ئاگادارکردنەوەی مۆبایل چالاک کرا. 🔔");
    } catch (error) {
      setMessage(
        "هەڵە لە چالاککردنی ئاگادارکردنەوە: " + error.message
      );
    } finally {
      setPushLoading(false);
    }
  }

  async function saveNote() {
    if (!content.trim()) {
      setMessage("تکایە تێبینییەک بنووسە.");
      return;
    }

    if (reminder && new Date(reminder).getTime() < Date.now()) {
      setMessage("کاتی بیرخستنەوە نابێت لە ڕابردوودا بێت.");
      return;
    }

    try {
      setSaving(true);

      const values = {
        content: content.trim(),
        reminder_at: reminder
          ? new Date(reminder).toISOString()
          : null,
        reminder_sent_at: null,
        updated_at: new Date().toISOString(),
      };

      const result = editingId
        ? await supabase
            .from("notes")
            .update(values)
            .eq("id", editingId)
            .eq("store_id", STORE_ID)
        : await supabase
            .from("notes")
            .insert([{ ...values, store_id: STORE_ID }]);

      if (result.error) {
        setMessage("هەڵە: " + result.error.message);
        return;
      }

      resetForm();
      setMessage("تێبینییەکە پاشەکەوت کرا.");
      await loadNotes();
    } finally {
      setSaving(false);
    }
  }

  function editNote(note) {
    setEditingId(note.id);
    setContent(note.content);

    setReminder(
      note.reminder_at
        ? new Date(
            new Date(note.reminder_at).getTime() -
              new Date().getTimezoneOffset() * 60000
          )
            .toISOString()
            .slice(0, 16)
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
    await loadNotes();
  }

  async function toggleCompleted(note) {
    const { error } = await supabase
      .from("notes")
      .update({
        is_completed: !note.is_completed,
        reminder_sent_at: !note.is_completed
          ? note.reminder_sent_at
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", note.id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە: " + error.message);
      return;
    }

    await loadNotes();
  }

  const dark = theme === "dark";

  const c = {
    page: dark ? "#121816" : "#f3f7f4",
    panel: dark ? "#1c2722" : "#ffffff",
    panelAlt: dark ? "#26332c" : "#edf3ef",
    text: dark ? "#e5eee8" : "#173b2b",
    muted: dark ? "#a6b5aa" : "#64756b",
    gold: dark ? "#e5bd52" : "#9a741c",
    border: dark ? "#39483f" : "#dce7df",
    input: dark ? "#202c26" : "#ffffff",
    button: dark ? "#26332c" : "#edf3ef",
    buttonText: dark ? "#e5bd52" : "#145a3a",
    warningBg: dark ? "#351c1c" : "#fff0ed",
    warningBorder: dark ? "#9f3434" : "#e7b5ae",
    warningText: dark ? "#ffaaaa" : "#a83229",
    upcomingBg: dark ? "#302918" : "#fff8e5",
    upcomingBorder: dark ? "#76602c" : "#e7d49a",
    upcomingText: dark ? "#eee0b5" : "#725719",
  };

  const panel = {
    background: c.panel,
    border: `1px solid ${c.border}`,
    borderRadius: "16px",
    padding: "18px",
    marginTop: "16px",
    boxShadow: dark
      ? "0 5px 20px #00000035"
      : "0 5px 20px #173b2b0c",
  };

  const label = {
    display: "block",
    color: c.gold,
    fontWeight: "bold",
    margin: "15px 0 8px",
    fontSize: "14px",
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    borderRadius: "10px",
    border: `1px solid ${c.border}`,
    background: c.input,
    color: c.text,
    fontSize: "16px",
    boxSizing: "border-box",
    outline: "none",
  };

  const primary = {
    width: "100%",
    padding: "14px",
    marginTop: "15px",
    background: dark ? "#28764f" : "#145a3a",
    color: "#ffffff",
    border: "none",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  };

  const secondary = {
    padding: "10px 14px",
    border: `1px solid ${c.border}`,
    borderRadius: "9px",
    background: c.button,
    color: c.buttonText,
    fontWeight: "bold",
    cursor: "pointer",
  };

  const overdueNotes = notes.filter(
    (note) =>
      note.reminder_at &&
      new Date(note.reminder_at).getTime() <= now &&
      !note.is_completed
  );

  const upcomingNotes = notes.filter(
    (note) =>
      note.reminder_at &&
      new Date(note.reminder_at).getTime() > now &&
      !note.is_completed
  );

  if (authChecking) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: c.page,
          color: c.gold,
          fontFamily: "Arial, sans-serif",
        }}
      >
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        background: c.page,
        color: c.text,
        padding: "20px 14px 45px",
        fontFamily: "Arial, sans-serif",
        transition: "background 0.25s ease, color 0.25s ease",
      }}
    >
      <div style={{ maxWidth: "760px", margin: "auto" }}>
        <a
          href="/"
          style={{
            color: c.gold,
            textDecoration: "none",
            fontWeight: "bold",
            display: "inline-block",
            marginBottom: "22px",
          }}
        >
          ← گەڕانەوە بۆ سەرەتا
        </a>

        <header>
          <h1 style={{ color: c.gold, fontSize: "25px", margin: "5px 0 8px" }}>
            📝 تێبینی و بیرخستنەوە
          </h1>
          <p style={{ color: c.muted, fontSize: "14px", marginBottom: "22px" }}>
            بەڕێوەبردنی تێبینی و کاتە گرنگەکان
          </p>
        </header>

        <section style={panel}>
          <h3 style={{ color: c.gold, marginTop: 0 }}>
            🔔 ئاگادارکردنەوەی مۆبایل
          </h3>
          <p style={{ color: c.muted, fontSize: "13px" }}>
            بۆ وەرگرتنی بیرخستنەوەکان لە مۆبایل.
          </p>

          <button
            onClick={enableNotifications}
            disabled={pushLoading}
            style={{ ...primary, opacity: pushLoading ? 0.6 : 1 }}
          >
            {pushLoading
              ? "چاوەڕێ بکە..."
              : "چالاککردنی ئاگادارکردنەوە 🔔"}
          </button>
        </section>

        {overdueNotes.length > 0 && (
          <section
            style={{
              ...panel,
              borderColor: c.warningBorder,
              background: c.warningBg,
            }}
          >
            <h3 style={{ color: c.warningText, marginTop: 0 }}>
              ⚠️ بیرخستنەوەی دواخراو ({overdueNotes.length})
            </h3>

            {overdueNotes.map((note) => (
              <p key={note.id} style={{ color: c.warningText }}>
                • {note.content}
              </p>
            ))}
          </section>
        )}

        {upcomingNotes.length > 0 && (
          <section
            style={{
              ...panel,
              borderColor: c.upcomingBorder,
              background: c.upcomingBg,
            }}
          >
            <h3 style={{ color: c.upcomingText, marginTop: 0 }}>
              🔔 بیرخستنەوەکانی داهاتوو ({upcomingNotes.length})
            </h3>

            {upcomingNotes.slice(0, 5).map((note) => (
              <p
                key={note.id}
                style={{ color: c.upcomingText, fontSize: "14px" }}
              >
                • {note.content}
                <br />
                <span style={{ color: c.muted, fontSize: "12px" }}>
                  {new Date(note.reminder_at).toLocaleString("ku-IQ")}
                </span>
              </p>
            ))}
          </section>
        )}

        <section style={panel}>
          <h3 style={{ color: c.gold, marginTop: 0 }}>
            {editingId
              ? "✏️ دەستکاریکردنی تێبینی"
              : "➕ زیادکردنی تێبینی نوێ"}
          </h3>

          <label style={label}>ناوەڕۆکی تێبینی</label>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="تێبینییەکەت لێرە بنووسە..."
            rows={5}
            style={{
              ...inputStyle,
              resize: "vertical",
              lineHeight: 1.8,
            }}
          />

          <label style={label}>
            کاتی بیرخستنەوە (ئارەزوومەندانە)
          </label>

          <input
            type="datetime-local"
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
            style={inputStyle}
          />

          <button
            onClick={saveNote}
            disabled={saving}
            style={{ ...primary, opacity: saving ? 0.6 : 1 }}
          >
            {saving
              ? "چاوەڕێ بکە..."
              : editingId
              ? "پاشەکەوتکردنی گۆڕانکاری"
              : "➕ زیادکردنی تێبینی"}
          </button>

          {editingId && (
            <button
              onClick={resetForm}
              style={{
                ...secondary,
                width: "100%",
                marginTop: "9px",
              }}
            >
              هەڵوەشاندنەوە
            </button>
          )}
        </section>

        {message && (
          <div
            style={{
              background: c.panelAlt,
              border: `1px solid ${c.border}`,
              padding: "13px",
              borderRadius: "10px",
              marginTop: "15px",
              color: c.text,
              overflowWrap: "anywhere",
              fontSize: "14px",
            }}
          >
            {message}
          </div>
        )}

        <h2
          style={{
            color: c.gold,
            fontSize: "19px",
            marginTop: "28px",
            marginBottom: "14px",
          }}
        >
          📋 هەموو تێبینییەکان ({notes.length})
        </h2>

        {loading ? (
          <p style={{ color: c.muted }}>چاوەڕێ بکە...</p>
        ) : notes.length === 0 ? (
          <section style={panel}>
            <p style={{ color: c.muted, textAlign: "center" }}>
              هێشتا هیچ تێبینییەک نییە.
            </p>
          </section>
        ) : (
          notes.map((note) => {
            const overdue =
              note.reminder_at &&
              new Date(note.reminder_at).getTime() <= now &&
              !note.is_completed;

            return (
              <article
                key={note.id}
                style={{
                  ...panel,
                  borderRight: note.is_completed
                    ? "5px solid #777777"
                    : overdue
                    ? "5px solid #dc4444"
                    : `5px solid ${c.gold}`,
                  opacity: note.is_completed ? 0.7 : 1,
                }}
              >
                <p
                  style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.9,
                    textDecoration: note.is_completed
                      ? "line-through"
                      : "none",
                    color: note.is_completed ? c.muted : c.text,
                    overflowWrap: "anywhere",
                  }}
                >
                  {note.content}
                </p>

                {note.reminder_at && (
                  <p
                    style={{
                      color: overdue ? c.warningText : c.gold,
                      fontSize: "13px",
                      fontWeight: "bold",
                    }}
                  >
                    {overdue
                      ? "⚠️ بیرخستنەوە دواخراوە: "
                      : "🔔 بیرخستنەوە: "}
                    {new Date(note.reminder_at).toLocaleString("ku-IQ")}
                  </p>
                )}

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "15px",
                  }}
                >
                  <button
                    onClick={() => toggleCompleted(note)}
                    style={secondary}
                  >
                    {note.is_completed ? "نەکراوە" : "✓ تەواو بوو"}
                  </button>

                  <button
                    onClick={() => editNote(note)}
                    style={secondary}
                  >
                    ✏️ دەستکاری
                  </button>

                  <button
                    onClick={() => deleteNote(note.id)}
                    style={{
                      ...secondary,
                      color: c.warningText,
                      borderColor: c.warningBorder,
                      background: c.warningBg,
                    }}
                  >
                    🗑 سڕینەوە
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
