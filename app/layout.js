
import "./globals.css";

export const metadata = {
  title: "هۆشەنگ مارکێت",
  description: "بەڕێوەبردنی هۆشەنگ مارکێت",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ku" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
