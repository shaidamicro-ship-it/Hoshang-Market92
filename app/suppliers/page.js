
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

  const field = {
    width: "100%",
    padding: "13px",
    marginTop: "10px",
    borderRadius: "9px",
    border: "1px solid #ccd8ce",
    boxSizing: "border-box",
    fontSize: "16px",
    fontFamily: "Arial",
  };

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

  // بارکردنی دابینکەران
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
    if (!authChecking) {
      load();
    }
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

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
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

    if (!confirmed) return;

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

      if (editingId === id) {
        cancelEdit();
      }

      await load();
    } catch (error) {
      setMessage("هەڵە: " + safeText(error?.message));
    } finally {
      setLoading(false);
    }
  }

  if (authChecking) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          direction: "rtl",
          fontFamily: "Arial",
          background: "#f3f7f4",
          color: "#173b2b",
        }}
      >
        تکایە چاوەڕێ بکە...
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f3f7f4",
        padding: "20px",
        direction: "rtl",
        fontFamily: "Arial",
        color: "#173b2b",
      }}
    >
      <header
        style={{
          background: "#145a3a",
          color: "white",
          padding: "20px",
          borderRadius: "16px",
          textAlign: "center",
        }}
      >
        <h2>هۆشەنگ مارکێت</h2>
        <p>بەشی دابینکەران</p>
      </header>

      <h3>
        {editingId
          ? "دەستکاری زانیارییەکانی دابینکەر"
          : "زیادکردنی دابینکەر"}
      </h3>

      <input
        style={field}
        placeholder="ناوی کۆمپانیا"
        value={form.name}
        onChange={(e) => change("name", e.target.value)}
      />

      <input
        style={field}
        placeholder="ژمارەی تەلەفۆن"
        value={form.phone}
        onChange={(e) => change("phone", e.target.value)}
      />

      <input
        style={field}
        placeholder="ناوی نوێنەری فرۆشتن"
        value={form.sales_rep_name}
        onChange={(e) => change("sales_rep_name", e.target.value)}
      />

      <input
        style={field}
        placeholder="ناوی شۆفێر"
        value={form.driver_name}
        onChange={(e) => change("driver_name", e.target.value)}
      />

      <input
        style={field}
        placeholder="ژمارەی تەلەفۆنی شۆفێر"
        value={form.driver_phone}
        onChange={(e) => change("driver_phone", e.target.value)}
      />

      <textarea
        style={{
          ...field,
          minHeight: "110px",
          resize: "vertical",
          lineHeight: "1.8",
        }}
        placeholder="تێبینی"
        value={form.notes}
        onChange={(e) => change("notes", e.target.value)}
      />

      <button
        onClick={save}
        disabled={loading}
        style={{
          width: "100%",
          padding: "14px",
          marginTop: "12px",
          background: loading ? "#94a3b8" : "#218653",
          color: "white",
          border: "none",
          borderRadius: "9px",
          fontSize: "17px",
        }}
      >
        {loading
          ? "تکایە چاوەڕێ بکە..."
          : editingId
          ? "پاشەکەوتکردنی گۆڕانکارییەکان"
          : "+ زیادکردنی دابینکەر"}
      </button>

      {editingId && (
        <button
          onClick={cancelEdit}
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            marginTop: "8px",
            background: "#64748b",
            color: "white",
            border: "none",
            borderRadius: "9px",
            fontSize: "16px",
          }}
        >
          هەڵوەشاندنەوە
        </button>
      )}

      {message && (
        <div
          style={{
            marginTop: "15px",
            padding: "12px",
            background: "#e5f3e9",
            borderRadius: "9px",
            overflowWrap: "anywhere",
            lineHeight: "1.8",
          }}
        >
          {message}
        </div>
      )}

      <h3 style={{ marginTop: "25px" }}>
        لیستی دابینکەران ({items.length})
      </h3>

      {items.length === 0 && (
        <p style={{ textAlign: "center", color: "#64748b" }}>
          هیچ دابینکەرێک نییە یان زانیارییەکان بار نەکراون.
        </p>
      )}

      {items.map((item) => (
        <div
          key={item.id}
          style={{
            background: "white",
            padding: "15px",
            marginTop: "12px",
            borderRadius: "12px",
            overflowWrap: "anywhere",
            lineHeight: "1.8",
          }}
        >
          <h3>{safeText(item.name)}</h3>

          <p>تەلەفۆن: {safeText(item.phone)}</p>

          <p>
            نوێنەری فرۆشتن: {safeText(item.sales_rep_name)}
          </p>

          <p>شۆفێر: {safeText(item.driver_name)}</p>

          <p>
            تەلەفۆنی شۆفێر: {safeText(item.driver_phone)}
          </p>

          <div
            style={{
              background: "#f3f7f4",
              padding: "10px",
              borderRadius: "8px",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              marginBottom: "12px",
            }}
          >
            <strong>تێبینی:</strong>
            <p style={{ margin: "5px 0" }}>
              {safeText(item.notes) || "هیچ تێبینییەک نییە"}
            </p>
          </div>

          <button
            onClick={() => startEdit(item)}
            disabled={loading}
            style={{
              background: "#2563eb",
              color: "white",
              border: "none",
              padding: "10px 14px",
              borderRadius: "7px",
            }}
          >
            دەستکاری
          </button>

          <button
            onClick={() => remove(item.id)}
            disabled={loading}
            style={{
              background: "#dc2626",
              color: "white",
              border: "none",
              padding: "10px 14px",
              borderRadius: "7px",
              marginRight: "8px",
            }}
          >
            سڕینەوە
          </button>
        </div>
      ))}
    </main>
  );
}
