// Kết nối Supabase Backend (dùng Publishable Key an toàn cho frontend)
// Mọi quyền truy cập dữ liệu được bảo vệ bằng Row-Level Security (RLS) trên máy chủ.
window.SUPABASE_URL = "https://ijtnalnkfenpcxihonpd.supabase.co";
window.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_W0jMaPCAk83LOhAgutkyXQ_WDqbp76v";

window.sb = window.supabase.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_PUBLISHABLE_KEY
);

window.HSK_SKILL_LABELS = {
  vocab: "Từ vựng",
  fill: "Điền từ",
  grammar: "Ngữ pháp",
  reading: "Đọc hiểu"
};

window.HSK_LETTERS = ["A", "B", "C", "D"];

window.hskEscapeHTML = function (str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
};

window.hskShowToast = function (msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.hskShowToast._t);
  window.hskShowToast._t = setTimeout(() => el.classList.add("hidden"), 3000);
};

window.hskSpeakChinese = function (text) {
  if (!("speechSynthesis" in window)) {
    window.hskShowToast("Trình duyệt này không hỗ trợ phát âm tự động.");
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "zh-CN";
  utter.rate = 0.9;
  utter.onstart = () => window.dispatchEvent(new CustomEvent("hsk-tts-start"));
  utter.onend = () => window.dispatchEvent(new CustomEvent("hsk-tts-end"));
  utter.onerror = () => window.dispatchEvent(new CustomEvent("hsk-tts-end"));
  window.speechSynthesis.speak(utter);
};

// Ghi nhận lượt truy cập (mỗi phiên 1 lần/trang qua Edge Function bảo mật)
window.hskTrackVisit = function (pageName) {
  try {
    const key = `hsk_visited_${pageName}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch(`${window.SUPABASE_URL}/functions/v1/log-visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page: pageName,
        screen: `${window.screen.width}x${window.screen.height}`,
        referrer: document.referrer || ""
      }),
      keepalive: true
    }).catch(() => {});
  } catch {}
};
