"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

export default function Suppliers() {
  const [items, setItems] = useState([]);
  const [company, setCompany] = useState("");
  const [sales, setSales] = useState("");
  const [salesPhone, setSalesPhone] = useState("");
  const [driver, setDriver] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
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
    if (!company.trim()) {
      setMessage("ناوی کۆمپانیا پێویستە");
      return;
    }

    const { error } = await supabase.from("suppliers").insert({
      store_id: STORE_ID,
      company_name: company,
      sales_rep_name: sales,
      sales_rep_phone: salesPhone,
      driver_name: driver,
      driver_phone: driverPhone,
      notes,
    });

    if (error) setMessage(error.message);
    else {
      setCompany("");
      setSales("");
      setSalesPhone("");
      setDriver("");
      setDriverPhone("");
      setNotes("");
      setMessage("دابینکەر زیادکرا");
      load();
    }
  }

  async function remove(id) {
    if (!confirm("دڵنیایت لە سڕینەوە؟")) return;
    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) setMessage(error.message);
    else load();
  }

  async function edit(item) {
    const name = prompt("ناوی کۆمپانیا:", item.company_name);
    if (!name) return;

    const { error } = await supabase
      .from("suppliers")
      .update({ company_name: name })
      .eq("id", item.id)
      .eq("store_id", STORE_ID);

    if (error) setMessage(error.message);
    else load();
  }

  const field = {
    width: "100%",
    padding: "12px",
    marginTop: "9px",
    border: "1px solid #ccd8ce",
    borderRadius: "9px",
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

      <h3>زیادکردنی دابینکەری نوێ</h3>

      <input style={field} placeholder="ناوی کۆمپانیا"
        value={company} onChange={e => setCompany(e.target.value)} />

      <input style={field} placeholder="ناوی نوێنەری فرۆشتن"
        value={sales} onChange={e => setSales(e.target.value)} />

      <input style={field} placeholder="ژمارەی تەلەفۆنی نوێنەر"
        value={salesPhone} onChange={e => setSalesPhone(e.target.value)} />

      <input style={field} placeholder="ناوی شۆفێر"
        value={driver} onChange={e => setDriver(e.target.value)} />

      <input style={field} placeholder="ژمارەی تەلەفۆنی شۆفێر"
        value={driverPhone} onChange={e => setDriverPhone(e.target.value)} />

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
          <h3>{item.company_name}</h3>
          <p>نوێنەری فرۆشتن: {item.sales_rep_name}</p>
          <p>تەلەفۆن: {item.sales_rep_phone}</p>
          <p>شۆفێر: {item.driver_name}</p>
          <p>تەلەفۆنی شۆفێر: {item.driver_phone}</p>
          <p>تێبینی: {item.notes}</p>

          <button onClick={() => edit(item)}>دەستکاری</button>
          <button onClick={() => remove(item.id)}
            style={{ marginRight: "8px", color: "red" }}>
            سڕینەوە
          </button>
        </div>
      ))}
    </main>
  );
}
