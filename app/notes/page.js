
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

  // پشکنینی چوونەژوورەوە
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

      const publicKey =
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("VAPID Public Key نەدۆزرایەوە.");
      }

      const permission =
        await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error(
          "ڕێگەپێدانی ئاگادارکردنەوە نەدرا."
        );
      }

      const registration =
        await navigator.serviceWorker.register("/sw.js");

      await registration.ready;

      let subscription =
        await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription =
          await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey:
              urlBase64ToUint8Array(publicKey),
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

      setMessage(
        "ئاگادارکردنەوەی مۆبایل چالاک کرا. 🔔"
      );
    } catch (error) {
      setMessage(
        "هەڵە لە چالاککردنی ئاگادارکردنەوە: " +
          error.message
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

    if (
      reminder &&
      new Date(reminder).getTime() < Date.now()
    ) {
      setMessage(
        "کاتی بیرخستنەوە نابێت لە ڕابردوودا بێت."
      );
      return;
    }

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
          .insert([
            {
              ...values,
              store_id: STORE_ID,
            },
          ]);

    if (result.error) {
      setMessage("هەڵە: " + result.error.message);
      return;
    }

    resetForm();
    setMessage("تێبینییەکە پاشەکەوت کرا.");

    await loadNotes();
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
    if (!confirm("دڵنیایت لە سڕینەوەی ئەم تێبینییە؟")) {
      return;
    }

    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە: " + error.message);
      return;
    }

    if (editingId === id) {
      resetForm();
    }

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

  // تا پشکنینی هەژمار تەواو نەبێت، ناوەڕۆک پیشان نادرێت
  if (authChecking) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f1f5f9",
          fontFamily: "Arial",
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
        background: "#f1f5f9",
        padding: "20px",
        fontFamily: "Arial",
      }}
    >
      <div style={{ maxWidth: "700px", margin: "auto" }}>
        <a
          href="/"
          style={{
            color: "#166534",
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          ← گەڕانەوە بۆ سەرەتا
        </a>

        <h1 style={{ color: "#14532d", marginTop: "25px" }}>
          📝 بەشی تێبینی و بیرخستنەوە
        </h1>

        <button
          onClick={enableNotifications}
          disabled={pushLoading}
          style={{
            width: "100%",
            padding: "13px",
            marginTop: "15px",
            background: "#1d4ed8",
            color: "white",
            border: "none",
            borderRadius: "9px",
            fontSize: "16px",
            fontWeight: "bold",
          }}
        >
          {pushLoading
            ? "چاوەڕێ بکە..."
            : "🔔 چالاککردنی ئاگادارکردنەوەی مۆبایل"}
        </button>

        {overdueNotes.length > 0 && (
          <section
            style={{
              background: "#fee2e2",
              border: "1px solid #f87171",
              padding: "15px",
              borderRadius: "12px",
              marginTop: "18px",
            }}
          >
            <h3 style={{ color: "#991b1b", marginTop: 0 }}>
              ⚠️ بیرخستنەوەی دواخراو ({overdueNotes.length})
            </h3>

            {overdueNotes.map((note) => (
              <p key={note.id} style={{ color: "#991b1b" }}>
                • {note.content}
              </p>
            ))}
          </section>
        )}

        {upcomingNotes.length > 0 && (
          <section
            style={{
              background: "#fef3c7",
              border: "1px solid #fbbf24",
              padding: "15px",
              borderRadius: "12px",
              marginTop: "12px",
            }}
          >
            <h3 style={{ color: "#92400e", marginTop: 0 }}>
              🔔 بیرخستنەوەکانی داهاتوو ({upcomingNotes.length})
            </h3>

            {upcomingNotes.slice(0, 5).map((note) => (
              <p key={note.id} style={{ color: "#92400e" }}>
                • {note.content} —{" "}
                {new Date(note.reminder_at).toLocaleString("ku-IQ")}
              </p>
            ))}
          </section>
        )}

        <section
          style={{
            background: "white",
            padding: "18px",
            borderRadius: "14px",
            marginTop: "20px",
            boxShadow: "0 2px 8px #00000010",
          }}
        >
          <h3>
            {editingId
              ? "دەستکاریکردنی تێبینی"
              : "زیادکردنی تێبینی نوێ"}
          </h3>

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
              direction: "rtl",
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
              boxSizing: "border-box",
            }}
          />

          <button
            onClick={saveNote}
            style={{
              width: "100%",
              marginTop: "15px",
              padding: "13px",
              background: "#166534",
              color: "white",
              border: "none",
              borderRadius: "9px",
              fontSize: "16px",
              fontWeight: "bold",
            }}
          >
            {editingId
              ? "پاشەکەوتکردنی گۆڕانکاری"
              : "زیادکردنی تێبینی"}
          </button>

          {editingId && (
            <button
              onClick={resetForm}
              style={{
                width: "100%",
                marginTop: "8px",
                padding: "11px",
                border: "1px solid #cbd5e1",
                borderRadius: "9px",
                background: "white",
              }}
            >
              هەڵوەشاندنەوە
            </button>
          )}
        </section>

        {message && (
          <p
            style={{
              background: "white",
              padding: "12px",
              borderRadius: "8px",
              color: "#166534",
              overflowWrap: "anywhere",
            }}
          >
            {message}
          </p>
        )}

        <h2 style={{ color: "#14532d", marginTop: "25px" }}>
          هەموو تێبینییەکان
        </h2>

        {loading ? (
          <p>چاوەڕێ بکە...</p>
        ) : notes.length === 0 ? (
          <p>هێشتا هیچ تێبینییەک نییە.</p>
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
                  background: "white",
                  padding: "16px",
                  borderRadius: "12px",
                  marginBottom: "12px",
                  borderRight: note.is_completed
                    ? "5px solid #94a3b8"
                    : overdue
                    ? "5px solid #dc2626"
                    : "5px solid #16a34a",
                }}
              >
                <p
                  style={{
                    whiteSpace: "pre-wrap",
                    textDecoration: note.is_completed
                      ? "line-through"
                      : "none",
                    color: note.is_completed
                      ? "#94a3b8"
                      : "#1e293b",
                  }}
                >
                  {note.content}
                </p>

                {note.reminder_at && (
                  <p
                    style={{
                      color: overdue ? "#dc2626" : "#64748b",
                      fontSize: "13px",
                      fontWeight: overdue ? "bold" : "normal",
                    }}
                  >
                    {overdue
                      ? "⚠️ بیرخستنەوە دواخراوە: "
                      : "🔔 بیرخستنەوە: "}
                    {new Date(note.reminder_at).toLocaleString("ku-IQ")}
                  </p>
                )}

                <button
                  onClick={() => toggleCompleted(note)}
                  style={{
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: "7px",
                    background: "#dcfce7",
                    marginLeft: "7px",
                  }}
                >
                  {note.is_completed ? "نەکراوە" : "تەواو بوو"}
                </button>

                <button
                  onClick={() => editNote(note)}
                  style={{
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: "7px",
                    background: "#dbeafe",
                    marginLeft: "7px",
                  }}
                >
                  دەستکاری
                </button>

                <button
                  onClick={() => deleteNote(note.id)}
                  style={{
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: "7px",
                    background: "#fee2e2",
                  }}
                >
                  سڕینەوە
                </button>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
