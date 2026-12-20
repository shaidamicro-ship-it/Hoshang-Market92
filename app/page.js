
"use client";

import { useState } from "react";

const categories = [
  "بازاڕ",
  "مامۆستا یاسین",
  "ڕەفیق",
  "سەیداوە",
  "چپس",
];

export default function Home() {
  const [section, setSection] = useState("");
  const [products, setProducts] = useState({});
  const [newProduct, setNewProduct] = useState("");
  const [search, setSearch] = useState("");

  function addProduct() {
    if (!newProduct.trim() || !section) return;

    setProducts((old) => ({
      ...old,
      [section]: [...(old[section] || []), {
        id: Date.now(),
        name: newProduct.trim(),
      }],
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
      background: "#f1f5f9",
      padding: "24px",
      direction: "rtl",
      fontFamily: "Arial",
      color: "#14532d",
    }}>
      <h1 style={{ textAlign: "center" }}>هۆشەنگ مارکێت</h1>

      {!section ? (
        <>
          <h2>کاڵاکان</h2>
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
          }}>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSection(category)}
                style={{
                  padding: "24px 10px",
                  background: "#14532d",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  fontSize: "18px",
                  cursor: "pointer",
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
              padding: "10px 18px",
              border: "none",
              borderRadius: "8px",
              background: "#14532d",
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
              marginBottom: "10px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
              fontSize: "16px",
            }}
          />

          <button
            onClick={addProduct}
            style={{
              width: "100%",
              padding: "13px",
              background: "#15803d",
              color: "white",
              border: "none",
              borderRadius: "8px",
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
              padding: "12px",
              marginTop: "18px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
              fontSize: "16px",
            }}
          />

          {(products[section] || [])
            .filter((item) =>
              item.name.includes(search)
            )
            .map((item) => (
              <div
                key={item.id}
                style={{
                  background: "white",
                  padding: "14px",
                  marginTop: "10px",
                  borderRadius: "8px",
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
                    borderRadius: "6px",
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
