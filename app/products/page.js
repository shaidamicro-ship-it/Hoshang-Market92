

"use client";

import { useState } from "react";

const categories = [
  "بازاڕ",
  "مامۆستا یاسین",
  "ڕەفیق",
  "سەیداوە",
  "چپس",
];

export default function Products() {
  const [section, setSection] = useState("");
  const [products, setProducts] = useState({});
  const [newProduct, setNewProduct] = useState("");
  const [search, setSearch] = useState("");

  function addProduct() {
    if (!newProduct.trim() || !section) return;

    setProducts((old) => ({
      ...old,
      [section]: [
        ...(old[section] || []),
        { id: Date.now(), name: newProduct.trim() },
      ],
    }));

    setNewProduct("");
  }

  function deleteProduct(id) {
    setProducts((old) => ({
      ...old,
      [section]: (old[section] || []).filter(
        (item) => item.id !== id
      ),
    }));
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f3f7f4",
      padding: "22px",
      direction: "rtl",
      fontFamily: "Arial, sans-serif",
      color: "#173b2b",
    }}>
      <header style={{
        background: "#145a3a",
        color: "white",
        padding: "22px",
        borderRadius: "18px",
        textAlign: "center",
      }}>
        <h1>هۆشەنگ مارکێت</h1>
        <p>بەشی کاڵاکان</p>
      </header>

      {!section ? (
        <>
          <h2>جۆری کاڵاکان هەڵبژێرە</h2>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "14px",
          }}>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSection(category)}
                style={{
                  padding: "24px 8px",
                  background: "white",
                  border: "1px solid #e1eae3",
                  borderRadius: "16px",
                  color: "#145a3a",
                  fontSize: "17px",
                  fontWeight: "bold",
                }}
              >
                {category}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button
            onClick={() => {
              setSection("");
              setSearch("");
            }}
            style={{
              marginTop: "18px",
              padding: "11px 18px",
              border: "none",
              borderRadius: "9px",
              background: "#145a3a",
              color: "white",
            }}
          >
            ← گەڕانەوە
          </button>

          <h2>{section}</h2>

          <input
            value={newProduct}
            onChange={(e) => setNewProduct(e.target.value)}
            placeholder="ناوی کاڵا بنووسە"
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "9px",
              border: "1px solid #ccd8ce",
              boxSizing: "border-box",
              fontSize: "16px",
            }}
          />

          <button
            onClick={addProduct}
            style={{
              width: "100%",
              marginTop: "10px",
              padding: "14px",
              background: "#218653",
              color: "white",
              border: "none",
              borderRadius: "9px",
              fontSize: "17px",
            }}
          >
            + زیادکردنی کاڵا
          </button>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="گەڕان بە ناوی کاڵا..."
            style={{
              width: "100%",
              marginTop: "18px",
              padding: "12px",
              borderRadius: "9px",
              border: "1px solid #ccd8ce",
              boxSizing: "border-box",
              fontSize: "16px",
            }}
          />

          {(products[section] || [])
            .filter((item) => item.name.includes(search))
            .map((item) => (
              <div
                key={item.id}
                style={{
                  background: "white",
                  padding: "14px",
                  marginTop: "10px",
                  borderRadius: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>{item.name}</span>
                <button
                  onClick={() => deleteProduct(item.id)}
                  style={{
                    background: "#dc2626",
                    color: "white",
                    border: "none",
                    padding: "8px 12px",
                    borderRadius: "7px",
                  }}
                >
                  سڕینەوە
                </button>
              </div>
            ))}
        </>
      )}
    </main>
  );
}
