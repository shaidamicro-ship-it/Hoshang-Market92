
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";

const categories = [
  "بازاڕ",
  "مامۆستا یاسین",
  "ڕەفیق",
  "سەیداوە",
  "چپس",
  "پاککەرەوە",
  "بنەسڵاوە",
  "موحسین لەعابە",
  "موستەفا کێک",
];

export default function Products() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);
  const [section, setSection] = useState("");
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        router.replace("/login");
      } else {
        setAuthChecking(false);
      }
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
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function loadProducts(category) {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, created_at")
      .eq("store_id", STORE_ID)
      .eq("category", category)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("هەڵە لە وەرگرتنی کاڵاکان: " + error.message);
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (section && !authChecking) {
      loadProducts(section);
    }
  }, [section, authChecking]);

  async function addProduct() {
    if (!newProduct.trim() || !section || loading) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase.from("products").insert({
      store_id: STORE_ID,
      name: newProduct.trim(),
      category: section,
    });

    if (error) {
      setMessage("هەڵە لە زیادکردن: " + error.message);
      setLoading(false);
    } else {
      setNewProduct("");
      await loadProducts(section);
    }
  }

  async function deleteProduct(id) {
    if (!confirm("دڵنیایت لە سڕینەوەی ئەم کاڵایە؟")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە لە سڕینەوە: " + error.message);
    } else {
      await loadProducts(section);
    }
  }

  async function editProduct(item) {
    const name = prompt("ناوی نوێی کاڵا:", item.name);

    if (!name || !name.trim()) return;

    const { error } = await supabase
      .from("products")
      .update({ name: name.trim() })
      .eq("id", item.id)
      .eq("store_id", STORE_ID);

    if (error) {
      setMessage("هەڵە لە دەستکاریکردن: " + error.message);
    } else {
      await loadProducts(section);
    }
  }

  if (authChecking) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        direction: "rtl",
        background: "#f3f7f4",
        color: "#145a3a"
      }}>
        تکایە چاوەڕێ بکە...
      </main>
    );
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
              setProducts([]);
              setSearch("");
              setMessage("");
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
            disabled={loading}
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

          {message && (
            <p style={{ color: "#dc2626", marginTop: "12px" }}>
              {message}
            </p>
          )}

          {loading && <p>تکایە چاوەڕێ بکە...</p>}

          {products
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
                  gap: "8px",
                }}
              >
                <span>{item.name}</span>

                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    onClick={() => editProduct(item)}
                    style={{
                      background: "#2563eb",
                      color: "white",
                      border: "none",
                      padding: "8px",
                      borderRadius: "7px",
                    }}
                  >
                    دەستکاری
                  </button>

                  <button
                    onClick={() => deleteProduct(item.id)}
                    style={{
                      background: "#dc2626",
                      color: "white",
                      border: "none",
                      padding: "8px",
                      borderRadius: "7px",
                    }}
                  >
                    سڕینەوە
                  </button>
                </div>
              </div>
            ))}
        </>
      )}
    </main>
  );
}
