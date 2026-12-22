
"use client";

import { useEffect, useState } from "react";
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

export default function Suppliers() {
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
  };

  async function load() {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("store_id", STORE_ID)
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setItems(data || []);
  }

  useEffect(() => {
    load();
  }, []);

  function change(key, value) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name || "",
      phone: item.phone || "",
      sales_rep_name: item.sales_rep_name || "",
      driver_name: item.driver_name || "",
      driver_phone: item.driver_phone || "",
      notes: item.notes || "",
    });
    setMessage("ئێستا دەتوانیت هەموو زانیارییەکان دەستکاری بکەیت");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  }

  async function save() {
    if (!form.name.trim()) {
      setMessage("ناوی کۆمپانیا بنووسە");
      return;
    }

    setLoading(true);
    setMessage("");

    let result;

    if (editingId) {
      result = await supabase
        .from("suppliers")
        .update(form)
        .eq("id", editingId)
        .eq("store_id", STORE_ID);
    } else {
      result = await supabase
        .from("suppliers")
        .insert({
          store_id: STORE_ID,
          ...form,
        });
    }

    if (result.error) {
      setMessage("هەڵە: " + result.error.message);
    } else {
      setMessage(editingId ? "گۆڕانکارییەکان پاشەکەوت کران" : "دابینکەر زیادکرا");
      setEditingId(null);
      setForm(emptyForm);
      await load();
    }

    setLoading(false);
  }

  async function remove(id) {
    if (!confirm("دڵنیایت؟ هەموو زانیارییەکانی ئەم کۆمپانیایە دەسڕدرێنەوە.")) return;

    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) setMessage("هەڵە: " + error.message);
    else {
      setMessage("دابینکەر سڕایەوە");
      if (editingId === id) cancelEdit();
      await load();
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f3f7f4",
      padding: "20px",
      direction: "rtl",
      fontFamily: "Arial",
      color: "#173b2b"
    }}>
      <header style={{
        background: "#145a3a",
        color: "white",
        padding: "20px",
        borderRadius: "16px",
        textAlign: "center"
      }}>
        <h2>هۆشەنگ مارکێت</h2>
        <p>بەشی دابینکەران</p>
      </header>

      <h3>{editingId ? "دەستکاری زانیارییەکانی دابینکەر" : "زیادکردنی دابینکەر"}</h3>

      <input style={field} placeholder="ناوی کۆمپانیا"
        value={form.name}
        onChange={e => change("name", e.target.value)} />

      <input style={field} placeholder="ژمارەی تەلەفۆن"
        value={form.phone}
        onChange={e => change("phone", e.target.value)} />

      <input style={field} placeholder="ناوی نوێنەری فرۆشتن"
        value={form.sales_rep_name}
        onChange={e => change("sales_rep_name", e.target.value)} />

      <input style={field} placeholder="ناوی شۆفێر"
        value={form.driver_name}
        onChange={e => change("driver_name", e.target.value)} />

      <input style={field} placeholder="ژمارەی تەلەفۆنی شۆفێر"
        value={form.driver_phone}
        onChange={e => change("driver_phone", e.target.value)} />

      <textarea style={field} placeholder="تێبینی"
        value={form.notes}
        onChange={e => change("notes", e.target.value)} />

      <button onClick={save} disabled={loading} style={{
        width: "100%",
        padding: "14px",
        marginTop: "12px",
        background: "#218653",
        color: "white",
        border: "none",
        borderRadius: "9px",
        fontSize: "17px"
      }}>
        {loading ? "تکایە چاوەڕێ بکە..." : editingId ? "پاشەکەوتکردنی گۆڕانکارییەکان" : "+ زیادکردنی دابینکەر"}
      </button>

      {editingId && (
        <button onClick={cancelEdit} style={{
          width: "100%",
          padding: "12px",
          marginTop: "8px",
          background: "#64748b",
          color: "white",
          border: "none",
          borderRadius: "9px",
          fontSize: "16px"
        }}>
          هەڵوەشاندنەوە
        </button>
      )}

      {message && <p>{message}</p>}

      <h3>لیستی دابینکەران</h3>

      {items.map(item => (
        <div key={item.id} style={{
          background: "white",
          padding: "15px",
          marginTop: "12px",
          borderRadius: "12px"
        }}>
          <h3>{item.name}</h3>
          <p>تەلەفۆن: {item.phone}</p>
          <p>نوێنەری فرۆشتن: {item.sales_rep_name}</p>
          <p>شۆفێر: {item.driver_name}</p>
          <p>تەلەفۆنی شۆفێر: {item.driver_phone}</p>
          <p>تێبینی: {item.notes}</p>

          <button onClick={() => startEdit(item)} style={{
            background: "#2563eb",
            color: "white",
            border: "none",
            padding: "9px 14px",
            borderRadius: "7px"
          }}>
            دەستکاری
          </button>

          <button onClick={() => remove(item.id)} style={{
            background: "#dc2626",
            color: "white",
            border: "none",
            padding: "9px 14px",
            borderRadius: "7px",
            marginRight: "8px"
          }}>
            سڕینەوە
          </button>
        </div>
      ))}
    </main>
  );
}
