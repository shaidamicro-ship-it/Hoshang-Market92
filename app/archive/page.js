"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const STORE_ID = "bc78401e-0e94-44e9-b5d0-a8dd1642834e";
const BUCKET = "market-archive";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const TOTAL_LIMIT = 1024 * 1024 * 1024;
const SHARE_DAYS = 7;

const categories = [
  "گشتی",
  "پسولەی کڕین",
  "پسولەی فرۆشتن",
  "بەڵگەی دابینکەران",
  "وەسڵ و پسوولە",
  "گرێبەست",
  "بەڵگەنامەی تر",
];

function formatSize(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isImage(file) {
  return (
    file.mime_type?.startsWith("image/") &&
    file.mime_type !== "image/svg+xml"
  );
}

function fileIcon(file) {
  const type = file.mime_type || "";
  const name = (file.file_name || "").toLowerCase();

  if (type === "application/pdf" || name.endsWith(".pdf")) return "📕";
  if (name.endsWith(".doc") || name.endsWith(".docx")) return "📘";
  if (name.endsWith(".xls") || name.endsWith(".xlsx")) return "📗";
  if (name.endsWith(".zip") || name.endsWith(".rar")) return "🗜️";
  return "📄";
}

export default function ArchivePage() {
  const router = useRouter();

  const [theme, setTheme] = useState("light");

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("هەموو");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("گشتی");
  const [notes, setNotes] = useState("");
  const [documentDate, setDocumentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [sharingId, setSharingId] = useState(null);

  const [thumbnails, setThumbnails] = useState({});
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // هاوئاهەنگکردن لەگەڵ دۆخی فەرمی ئەپ
  useEffect(() => {
    function readTheme() {
      const saved = localStorage.getItem("hoshang-theme");
      const isDark =
        saved === "dark" ||
        (saved !== "light" &&
          document.documentElement.classList.contains("dark"));

      setTheme(isDark ? "dark" : "light");
    }

    readTheme();

    // گوێگرتن لە گۆڕینی دۆخ لە هەمان پەڕە
    const observer = new MutationObserver(() => {
      readTheme();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // گوێگرتن لە گۆڕینی دۆخ لە تابێکی تر
    window.addEventListener("storage", readTheme);

    // پشتگیری لە ئاگادارکردنەوەی گۆڕینی دۆخ
    window.addEventListener("hoshang-theme-change", readTheme);

    return () => {
      observer.disconnect();
      window.removeEventListener("storage", readTheme);
      window.removeEventListener("hoshang-theme-change", readTheme);
    };
  }, []);

  const dark = theme === "dark";

  // هەمان ڕەنگەکانی پەڕەی سەرەکی
  const colors = {
    background: dark ? "#121816" : "#f3f7f4",
    surface: dark ? "#1c2722" : "#ffffff",
    surfaceTop: dark ? "#26332c" : "#edf3ef",
    text: dark ? "#e5eee8" : "#173b2b",
    muted: dark ? "#a6b5aa" : "#64756b",
    gold: "#c9a33a",
    goldText: dark ? "#e5bd52" : "#9a741c",
    border: dark ? "#526044" : "#d6c28a",
    inputBg: dark ? "#26332c" : "#ffffff",
    inputBorder: dark ? "#526044" : "#d1ddd4",
    progressBg: dark ? "#35433a" : "#e5e7eb",
    greenBg: dark ? "#20392b" : "#dcfce7",
    greenText: dark ? "#b8e7c5" : "#166534",
    blueBg: dark ? "#1c3047" : "#dbeafe",
    blueText: dark ? "#b9d7ff" : "#1d4ed8",
    redBg: dark ? "#421f1d" : "#fee2e2",
    redText: dark ? "#ffc5c0" : "#991b1b",
    modalBg: dark ? "#1c2722" : "#ffffff",
    modalHeader: dark ? "#080808" : "#173b2b",
  };

  // ستایلی هاوبەشی خانەکان
  const inputStyle = {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    margin: "8px 0 15px",
    border: `1px solid ${colors.inputBorder}`,
    borderRadius: "10px",
    background: colors.inputBg,
    color: colors.text,
    fontSize: "15px",
    outline: "none",
    colorScheme: dark ? "dark" : "light",
    transition: "background 0.25s ease, color 0.25s ease",
  };

  const sectionStyle = {
    background: colors.surface,
    color: colors.text,
    padding: "17px",
    borderRadius: "16px",
    marginBottom: "18px",
    border: `1px solid ${colors.border}`,
    boxShadow: dark
      ? "0 5px 15px #00000025"
      : "0 5px 15px #173b2b0a",
    transition: "background 0.25s ease, color 0.25s ease",
  };

  const actionStyle = {
    flex: "1 1 100px",
    padding: "11px 5px",
    border: "none",
    borderRadius: "9px",
    background: colors.greenBg,
    color: colors.greenText,
    fontWeight: "bold",
    cursor: "pointer",
  };

  // خوێندنەوەی فایلەکان
  async function loadFiles() {
    setLoading(true);

    const { data, error } = await supabase
      .from("archive_files")
      .select("*")
      .eq("store_id", STORE_ID)
      .order("created_at", { ascending: false });

    if (error) {
      alert("نەتوانرا فایلەکان بخوێندرێنەوە: " + error.message);
    } else {
      setFiles(data || []);
    }

    setLoading(false);
  }

  // پشکنینی چوونەژوورەوە
  useEffect(() => {
    let active = true;

    async function start() {
      const { data } = await supabase.auth.getSession();

      if (!active) return;

      if (!data.session) {
        router.replace("/login");
        return;
      }

      await loadFiles();
    }

    start();

    return () => {
      active = false;
    };
  }, [router]);

  // دروستکردنی وێنەی پێشبینین 70×70
  useEffect(() => {
    let active = true;

    async function createThumbnails() {
      const images = files.filter(isImage);
      const results = {};

      await Promise.all(
        images.map(async (file) => {
          const { data, error } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(file.file_path, 3600, {
              transform: {
                width: 140,
                height: 140,
                quality: 65,
                resize: "cover",
              },
            });

          if (!error && data?.signedUrl) {
            results[file.id] = data.signedUrl;
          }
        })
      );

      if (active) setThumbnails(results);
    }

    if (files.length) {
      createThumbnails();
    } else {
      setThumbnails({});
    }

    return () => {
      active = false;
    };
  }, [files]);

  // بارکردنی فایل
  async function uploadFile(e) {
    e.preventDefault();

    if (!selectedFile) {
      alert("تکایە فایلێک هەڵبژێرە.");
      return;
    }

    if (!title.trim()) {
      alert("ناوی بەڵگەنامە بنووسە.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      alert("قەبارەی فایل نابێت لە 10 MB زیاتر بێت.");
      return;
    }

    const used = files.reduce(
      (sum, file) => sum + Number(file.file_size || 0),
      0
    );

    if (used + selectedFile.size > TOTAL_LIMIT) {
      alert("شوێنی ئەرشیف پڕ بووە.");
      return;
    }

    setUploading(true);

    const safeName = selectedFile.name
      .replace(/[^\w.\-]+/g, "_")
      .slice(-120);

    const filePath = `${STORE_ID}/${Date.now()}_${safeName}`;

    const { data: userData } = await supabase.auth.getUser();

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, selectedFile, {
        upsert: false,
        contentType: selectedFile.type || "application/octet-stream",
      });

    if (uploadError) {
      alert("بارکردنی فایل سەرکەوتوو نەبوو: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("archive_files")
      .insert({
        store_id: STORE_ID,
        title: title.trim(),
        category,
        file_name: selectedFile.name,
        file_path: filePath,
        mime_type: selectedFile.type || null,
        file_size: selectedFile.size,
        document_date: documentDate,
        notes: notes.trim() || null,
        created_by: userData.user?.id || null,
      });

    if (insertError) {
      await supabase.storage.from(BUCKET).remove([filePath]);
      alert("تۆمارکردنی فایل سەرکەوتوو نەبوو: " + insertError.message);
      setUploading(false);
      return;
    }

    setTitle("");
    setNotes("");
    setSelectedFile(null);
    setCategory("گشتی");
    setDocumentDate(new Date().toISOString().slice(0, 10));

    const input = document.getElementById("archive-file-input");
    if (input) input.value = "";

    await loadFiles();
    setUploading(false);
    alert("فایلەکە بە سەرکەوتوویی هەڵگیرا.");
  }

  // کردنەوەی فایل لە ناو پەڕە
  async function openFile(file) {
    setPreviewFile(file);
    setPreviewUrl("");
    setPreviewLoading(true);

    const isImg = isImage(file);

    let result = null;

    if (isImg) {
      result = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(file.file_path, 3600, {
          transform: {
            width: 1600,
            quality: 85,
            resize: "contain",
          },
        });
    }

    if (!result || result.error) {
      result = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(file.file_path, 3600);
    }

    setPreviewLoading(false);

    if (result.error || !result.data?.signedUrl) {
      setPreviewFile(null);

      alert(
        "نەتوانرا فایلەکە بکرێتەوە. تکایە دڵنیابە لە مۆڵەتی بینینی فایلەکان.\n" +
          (result.error?.message || "")
      );
      return;
    }

    setPreviewUrl(result.data.signedUrl);
  }

  // شەیرکردنی فایل
  async function shareFile(file) {
    setSharingId(file.id);

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(file.file_path, SHARE_DAYS * 24 * 60 * 60);

    setSharingId(null);

    if (error) {
      alert("نەتوانرا لینکی شەیرکردن دروست بکرێت: " + error.message);
      return;
    }

    const shareUrl = data.signedUrl;

    try {
      if (navigator.share) {
        await navigator.share({
          title: file.title,
          text: `بەڵگەنامە: ${file.title}`,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        alert("لینکەکە کۆپی کرا.");
      } else {
        window.prompt("ئەم لینکە کۆپی بکە:", shareUrl);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        window.prompt("لینکی شەیرکردن:", shareUrl);
      }
    }
  }

  // سڕینەوەی فایل
  async function deleteFile(file) {
    const confirmed = window.confirm(
      `دڵنیایت لە سڕینەوەی "${file.title}"؟`
    );

    if (!confirmed) return;

    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([file.file_path]);

    if (storageError) {
      alert("سڕینەوەی فایل سەرکەوتوو نەبوو: " + storageError.message);
      return;
    }

    const { error: dbError } = await supabase
      .from("archive_files")
      .delete()
      .eq("id", file.id)
      .eq("store_id", STORE_ID);

    if (dbError) {
      alert(
        "فایلەکە سڕایەوە، بەڵام تۆماری زانیارییەکە نەسڕایەوە: " +
          dbError.message
      );
      await loadFiles();
      return;
    }

    await loadFiles();
    alert("فایلەکە سڕایەوە.");
  }

  const filteredFiles = files.filter((file) => {
    const term = search.toLowerCase();

    const matchesSearch =
      (file.title || "").toLowerCase().includes(term) ||
      (file.file_name || "").toLowerCase().includes(term);

    const matchesCategory =
      categoryFilter === "هەموو" || file.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const usedBytes = files.reduce(
    (sum, file) => sum + Number(file.file_size || 0),
    0
  );

  const usedPercent = Math.min(100, (usedBytes / TOTAL_LIMIT) * 100);

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        background: colors.background,
        padding: "16px",
        fontFamily: "Arial, sans-serif",
        color: colors.text,
        transition: "background 0.25s ease, color 0.25s ease",
      }}
    >
      {/* سەرپەڕە */}
      <header
        style={{
          background: dark
            ? "linear-gradient(145deg, #080808, #26332c)"
            : "linear-gradient(145deg, #ffffff, #e7eee8)",
          color: colors.goldText,
          border: `2px solid ${colors.gold}`,
          borderRadius: "18px",
          padding: "20px",
          marginBottom: "20px",
          boxShadow: dark
            ? "0 8px 25px #00000070"
            : "0 8px 25px #173b2b18",
        }}
      >
        <Link
          href="/"
          style={{
            color: colors.goldText,
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          ← گەڕانەوە بۆ سەرەتا
        </Link>

        <h1 style={{ marginBottom: "5px" }}>
          🗂️ ئەرشیفی هۆشەنگ مارکێت
        </h1>

        <p style={{ color: colors.muted }}>
          پاراستنی بەڵگەنامە و فایلەکان
        </p>
      </header>

      {/* شوێنی بەردەست */}
      <section style={sectionStyle}>
        <h3 style={{ color: colors.goldText }}>شوێنی بەردەست</h3>

        <div
          style={{
            height: "12px",
            background: colors.progressBg,
            borderRadius: "10px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${usedPercent}%`,
              background: usedPercent > 90 ? "#dc2626" : "#15803d",
              transition: "width 0.3s ease",
            }}
          />
        </div>

        <p style={{ marginBottom: 0 }}>
          {formatSize(usedBytes)} لە 1 GB
        </p>

        <small style={{ color: colors.muted }}>
          ئەم ڕێژەیە بەپێی فایلە تۆمارکراوەکانی ئەرشیفە.
        </small>
      </section>

      {/* زیادکردنی بەڵگەنامە */}
      <form onSubmit={uploadFile} style={sectionStyle}>
        <h3 style={{ color: colors.goldText }}>
          ➕ زیادکردنی بەڵگەنامە
        </h3>

        <label>ناوی بەڵگەنامە</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ناوی فایل بنووسە"
          required
          style={inputStyle}
        />

        <label>جۆری بەڵگەنامە</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={inputStyle}
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <label>بەروار</label>
        <input
          type="date"
          value={documentDate}
          onChange={(e) => setDocumentDate(e.target.value)}
          style={inputStyle}
        />

        <label>تێبینی</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="تێبینییەک بنووسە"
          style={{
            ...inputStyle,
            minHeight: "75px",
            resize: "vertical",
          }}
        />

        <label>فایل (PDF، وێنە، Word و فایلەکانی تر)</label>
        <input
          id="archive-file-input"
          type="file"
          onChange={(e) =>
            setSelectedFile(e.target.files?.[0] || null)
          }
          required
          style={inputStyle}
        />

        <small style={{ color: colors.muted }}>
          زۆرترین قەبارەی هەر فایلێک: 10 MB
        </small>

        <button
          type="submit"
          disabled={uploading}
          style={{
            width: "100%",
            padding: "15px",
            marginTop: "15px",
            background: dark ? "#25613c" : "#14532d",
            color: "white",
            border: "none",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "bold",
            cursor: uploading ? "wait" : "pointer",
            opacity: uploading ? 0.6 : 1,
          }}
        >
          {uploading ? "تکایە چاوەڕێ بکە..." : "📤 بارکردنی فایل"}
        </button>
      </form>

      {/* لیستی فایلەکان */}
      <section style={sectionStyle}>
        <h3 style={{ color: colors.goldText }}>
          📁 فایلە هەڵگیراوەکان ({files.length})
        </h3>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="گەڕان بە ناوی فایل..."
          style={inputStyle}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={inputStyle}
        >
          <option value="هەموو">هەموو</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {loading ? (
          <p style={{ color: colors.goldText }}>
            چاوەڕێ بکە...
          </p>
        ) : filteredFiles.length === 0 ? (
          <p style={{ color: colors.muted }}>
            هیچ فایلێک نەدۆزرایەوە.
          </p>
        ) : (
          filteredFiles.map((file) => (
            <article
              key={file.id}
              style={{
                background: colors.surfaceTop,
                border: `1px solid ${colors.border}`,
                borderRadius: "13px",
                padding: "13px",
                marginTop: "12px",
                color: colors.text,
                transition: "background 0.25s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "11px",
                }}
              >
                <button
                  type="button"
                  onClick={() => openFile(file)}
                  title="کردنەوەی فایل"
                  style={{
                    width: "70px",
                    height: "70px",
                    minWidth: "70px",
                    padding: 0,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "9px",
                    overflow: "hidden",
                    background: colors.surface,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "30px",
                  }}
                >
                  {isImage(file) && thumbnails[file.id] ? (
                    <img
                      src={thumbnails[file.id]}
                      alt={file.title}
                      width="70"
                      height="70"
                      style={{
                        width: "70px",
                        height: "70px",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    fileIcon(file)
                  )}
                </button>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong
                    style={{
                      display: "block",
                      overflowWrap: "anywhere",
                      color: colors.text,
                    }}
                  >
                    {file.title}
                  </strong>

                  <p
                    style={{
                      margin: "6px 0",
                      color: colors.muted,
                      fontSize: "13px",
                    }}
                  >
                    {file.category} •{" "}
                    {formatSize(Number(file.file_size || 0))}
                  </p>

                  <small
                    style={{
                      color: colors.muted,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {file.file_name}
                  </small>
                </div>
              </div>

              <small
                style={{
                  color: colors.muted,
                  display: "block",
                  marginTop: "8px",
                }}
              >
                بەروار: {file.document_date || ""}
              </small>

              {file.notes && (
                <p style={{ fontSize: "14px", color: colors.text }}>
                  {file.notes}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "12px",
                }}
              >
                <button
                  type="button"
                  onClick={() => openFile(file)}
                  style={actionStyle}
                >
                  👁️ بینین / کردنەوە
                </button>

                <button
                  type="button"
                  onClick={() => shareFile(file)}
                  disabled={sharingId === file.id}
                  style={{
                    ...actionStyle,
                    background: colors.blueBg,
                    color: colors.blueText,
                    opacity: sharingId === file.id ? 0.6 : 1,
                  }}
                >
                  {sharingId === file.id
                    ? "⏳ ئامادەکردن..."
                    : "🔗 شەیرکردن"}
                </button>

                <button
                  type="button"
                  onClick={() => deleteFile(file)}
                  style={{
                    ...actionStyle,
                    background: colors.redBg,
                    color: colors.redText,
                  }}
                >
                  🗑️ سڕینەوە
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      {/* پەنجەرەی بینینی فایل */}
      {previewFile && (
        <div
          onClick={() => {
            setPreviewFile(null);
            setPreviewUrl("");
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.88)",
            display: "flex",
            flexDirection: "column",
            padding: "12px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: colors.modalHeader,
              color: "#e5bd52",
              borderRadius: "12px",
              padding: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
              border: `1px solid ${colors.gold}`,
            }}
          >
            <strong style={{ overflowWrap: "anywhere" }}>
              {previewFile.title}
            </strong>

            <button
              type="button"
              onClick={() => {
                setPreviewFile(null);
                setPreviewUrl("");
              }}
              style={{
                background: "#dc2626",
                color: "white",
                border: 0,
                borderRadius: "8px",
                padding: "9px 14px",
                fontSize: "17px",
                cursor: "pointer",
              }}
            >
              ✕ داخستن
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: "10px",
              background: colors.modalBg,
              color: colors.text,
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "auto",
            }}
          >
            {previewLoading ? (
              <p style={{ color: colors.goldText }}>
                ⏳ تکایە چاوەڕێ بکە...
              </p>
            ) : previewUrl ? (
              isImage(previewFile) ? (
                <img
                  src={previewUrl}
                  alt={previewFile.title}
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                  }}
                />
              ) : previewFile.mime_type === "application/pdf" ||
                previewFile.file_name?.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={previewUrl}
                  title={previewFile.title}
                  style={{
                    width: "100%",
                    height: "100%",
                    border: 0,
                    background: "white",
                  }}
                />
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    padding: "25px",
                    color: colors.text,
                  }}
                >
                  <div style={{ fontSize: "55px" }}>
                    {fileIcon(previewFile)}
                  </div>

                  <p>
                    ئەم جۆرە فایلە لە ناو ئەپەکەدا پێشبینین ناکرێت.
                  </p>

                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-block",
                      background: dark ? "#25613c" : "#14532d",
                      color: "white",
                      padding: "12px 22px",
                      borderRadius: "9px",
                      textDecoration: "none",
                    }}
                  >
                    کردنەوە / داگرتنی فایل
                  </a>
                </div>
              )
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
