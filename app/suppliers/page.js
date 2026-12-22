"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

export default function Suppliers() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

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

  async function add() {
    if (!name.trim()) {
      setMessage("ناوی دابینکەر بنووسە");
      return;
    }

    const { error } = await supabase.from("suppliers").insert({
      store_id: STORE_ID,
      name,
      phone,
      notes,
    });

    if (error) setMessage(error.message);
    else {
      setName("");
      setPhone("");
      setNotes("");
      setMessage("دابینکەر زیادکرا");
      load();
    }
  }

  async function edit(item) {
    const newName = prompt("ناوی دابینکەر:", item.name);
    if (!newName) return;

    const { error } = await supabase
      .from("suppliers")
      .update({ name: newName })
      .eq("id", item.id);

    if (error) setMessage(error.message);
    else load();
  }

  async function remove(id) {
    if (!confirm("دڵنیایت لە سڕینەوە؟")) return;

    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id);

    if (error) setMessage(error.message);
    else load();
  }

  const field = {
    width: "100%",
    padding: "13px",
    marginTop: "10px",
    borderRadius: "9px",
    border: "1px solid #ccd8ce",
    boxSizing: "border-box",
    fontSize: "16px",
  };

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

      <h3>زیادکردنی دابینکەر</h3>

      <input style={field} placeholder="ناوی دابینکەر"
        value={name} onChange={e => setName(e.target.value)} />

      <input style={field} placeholder="ژمارەی تەلەفۆن"
        value={phone} onChange={e => setPhone(e.target.value)} />

      <textarea style={field} placeholder="تێبینی"
        value={notes} onChange={e => setNotes(e.target.value)} />

      <button onClick={add} style={{
        width: "100%",
        padding: "14px",
        marginTop: "12px",
        background: "#218653",
        color: "white",
        border: "none",
        borderRadius: "9px",
        fontSize: "17px"
      }}>
        + زیادکردنی دابینکەر
      </button>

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
          <p>تێبینی: {item.notes}</p>
          <button onClick={() => edit(item)}>دەستکاری</button>
          <button onClick={() => remove(item.id)}
            style={{ marginRight: "8px" }}>
            سڕینەوە
          </button>
        </div>
      ))}
    </main>
  );
}
