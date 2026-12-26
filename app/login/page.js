
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const users = {
  waleed2000: "waleed2001@hoshangmarket.example",
  hoshang97: "hoshang97@hoshangmarket.example",
  shaida94: "shaida94@hoshangmarket.example",
};

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    const email = users[username.trim().toLowerCase()];

    if (!email) {
      setError("ناوی بەکارهێنەر هەڵەیە.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError("وشەی نهێنی یان زانیارییەکان هەڵەن.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f1f5f9",
      padding: 20,
      direction: "rtl"
    }}>
      <form onSubmit={handleLogin} style={{
        width: "100%",
        maxWidth: 380,
        background: "#fff",
        padding: 28,
        borderRadius: 18,
        boxShadow: "0 5px 25px #00000012"
      }}>
        <h1 style={{
          textAlign: "center",
          color: "#166534",
          fontSize: 27
        }}>
          هۆشەنگ مارکێت
        </h1>

        <p style={{
          textAlign: "center",
          color: "#64748b",
          marginBottom: 28
        }}>
          بەخێربێیت، تکایە بچۆ ژوورەوە
        </p>

        <label>ناوی بەکارهێنەر</label>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="ناوی بەکارهێنەر"
          autoComplete="username"
          required
          style={inputStyle}
        />

        <label>وشەی نهێنی</label>

        <div style={{
          position: "relative",
          width: "100%",
          marginTop: 9,
          marginBottom: 20
        }}>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="وشەی نهێنی"
            autoComplete="current-password"
            required
            style={{
              ...inputStyle,
              margin: 0,
              paddingLeft: 55
            }}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "شاردنەوەی پاسوۆرد" : "پیشاندانی پاسوۆرد"}
            title={showPassword ? "شاردنەوە" : "پیشاندان"}
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
              border: "none",
              background: "transparent",
              fontSize: 23,
              cursor: "pointer",
              padding: 5
            }}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {error && (
          <p style={{
            color: "#dc2626",
            textAlign: "center",
            fontSize: 14
          }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: 14,
            marginTop: 18,
            background: loading ? "#86a98e" : "#15803d",
            color: "white",
            border: 0,
            borderRadius: 10,
            fontSize: 17,
            fontWeight: "bold",
            cursor: "pointer"
          }}
        >
          {loading ? "چاوەڕێ بکە..." : "چوونەژوورەوە"}
        </button>
      </form>
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 13,
  marginTop: 9,
  marginBottom: 20,
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  boxSizing: "border-box",
  fontSize: 16,
  direction: "ltr"
};
