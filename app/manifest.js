
export default function manifest() {
  return {
    name: "هۆشەنگ مارکێت",
    short_name: "هۆشەنگ",
    description: "ئەپڵیکەیشنی هۆشەنگ مارکێت",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#145a3a",
    icons: [
      {
        src: "/icon.png",
        sizes: "1024x1024",
        type: "image/png",
        purpose: "any"
      }
    ]
  };
}
