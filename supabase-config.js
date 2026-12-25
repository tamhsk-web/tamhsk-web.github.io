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

// ==================== GIỌNG ĐỌC TIẾNG TRUNG (WEB SPEECH API) ====================
function scoreChineseVoice(v) {
  const name = (v.name || "").toLowerCase();
  const lang = (v.lang || "").toLowerCase().replace("_", "-");
  let score = 0;
  if (lang === "zh-cn" || lang.startsWith("zh-hans")) score += 40;
  else if (lang === "zh-tw" || lang.startsWith("zh-hant")) score += 20;
  else if (lang === "zh-hk") score += 15;
  else if (lang.startsWith("zh") || lang.startsWith("cmn")) score += 10;

  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 100;
  if (name.includes("xiaoxiao") || name.includes("yunxi") || name.includes("xiaoyi")) score += 60;
  if (name.includes("google") && (lang.includes("cn") || name.includes("普通话"))) score += 55;
  if (name.includes("tingting") || name.includes("ting-ting") || name.includes("meijia")) score += 45;
  return score;
}

window.hskGetChineseVoices = function () {
  if (!("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices() || [];
  const zh = all.filter((v) => {
    const lang = (v.lang || "").toLowerCase().replace("_", "-");
    const name = (v.name || "").toLowerCase();
    return (
      lang.startsWith("zh") ||
      lang.startsWith("cmn") ||
      name.includes("chinese") ||
      name.includes("mandarin") ||
      name.includes("普通话") ||
      name.includes("中文")
    );
  });
  return zh.sort((a, b) => scoreChineseVoice(b) - scoreChineseVoice(a));
};

window.hskSpeakChinese = function (text) {
  if (!("speechSynthesis" in window)) {
    window.hskShowToast("Trình duyệt này không hỗ trợ phát âm tự động.");
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.hskGetChineseVoices();
  const savedVoiceName = localStorage.getItem("hsk_tts_voice") || "auto";
  const savedRate = parseFloat(localStorage.getItem("hsk_tts_rate") || "0.85");

  let chosen = null;
  if (savedVoiceName !== "auto") {
    chosen = voices.find((v) => v.name === savedVoiceName) || null;
  }
  if (!chosen && voices.length > 0) {
    chosen = voices[0];
  }
  if (chosen) {
    utter.voice = chosen;
    utter.lang = chosen.lang || "zh-CN";
  } else {
    utter.lang = "zh-CN";
  }
  utter.rate = Number.isFinite(savedRate) ? Math.min(1.5, Math.max(0.5, savedRate)) : 0.85;
  utter.onstart = () => window.dispatchEvent(new CustomEvent("hsk-tts-start"));
  utter.onend = () => window.dispatchEvent(new CustomEvent("hsk-tts-end"));
  utter.onerror = () => window.dispatchEvent(new CustomEvent("hsk-tts-end"));
  window.speechSynthesis.speak(utter);
};

// Tự động gắn bảng Cài đặt nhanh (Giọng đọc, Tốc độ, Bật/Tắt hoạt ảnh) vào Sidebar Học viên
function mountStudentQuickSettings(nav) {
  if (!nav || nav.id !== "app-sidenav" || document.getElementById("hsk-student-settings")) return;
  const footer = nav.querySelector(".sidenav-footer");
  if (!footer) return;

  const savedRate = localStorage.getItem("hsk_tts_rate") || "0.85";
  const mascotsOn = localStorage.getItem("hsk_mascots_enabled") !== "off";
  const shimejiOn = localStorage.getItem("hsk_shimeji_enabled") !== "off";
  const shimejiSkin = localStorage.getItem("hsk_shimeji_skin") === "kuro" ? "kuro" : "white";

  const box = document.createElement("div");
  box.id = "hsk-student-settings";
  box.className = "sidenav-settings-box sidenav-settings-compact";
  box.innerHTML = `
    <button type="button" id="hsk-settings-toggle-btn" class="sidenav-settings-trigger" aria-expanded="false">
      <span>⚙️ Giọng đọc &amp; Hoạt ảnh</span>
      <span class="sidenav-caret" id="hsk-settings-caret">▾</span>
    </button>
    <div id="hsk-settings-body" class="sidenav-settings-body hidden">
      <div class="sidenav-setting-row">
        <label for="hsk-voice-select">🔊 Giọng đọc</label>
        <div style="display:flex; gap:4px; align-items:center;">
          <select id="hsk-voice-select" class="input input-xs" style="flex:1; min-width:0;"></select>
          <button type="button" id="hsk-voice-test" class="btn btn-secondary btn-xs" title="Nghe thử giọng đọc">▶</button>
        </div>
      </div>
      <div class="sidenav-setting-row">
        <label for="hsk-rate-select">⚡ Tốc độ</label>
        <select id="hsk-rate-select" class="input input-xs">
          <option value="0.65">0.65x (Chậm)</option>
          <option value="0.85">0.85x (Vừa)</option>
          <option value="1">1.0x (Chuẩn)</option>
          <option value="1.15">1.15x (Nhanh)</option>
        </select>
      </div>
      <div class="sidenav-setting-toggle">
        <span>🐼 Hoạt ảnh</span>
        <label class="hsk-switch" title="Bật hoặc tắt nhân vật hoạt ảnh chạy trên màn hình">
          <input type="checkbox" id="hsk-mascot-toggle" ${mascotsOn ? "checked" : ""} />
          <span class="hsk-switch-slider"></span>
        </label>
      </div>
      <div class="sidenav-setting-toggle shimeji-desktop-only">
        <span>🐈‍⬛ Thú cưng Shimeji</span>
        <label class="hsk-switch" title="Bật hoặc tắt thú cưng Shimeji trên máy tính">
          <input type="checkbox" id="hsk-shimeji-toggle" ${shimejiOn ? "checked" : ""} />
          <span class="hsk-switch-slider"></span>
        </label>
      </div>
      <div class="sidenav-setting-row shimeji-desktop-only" style="flex-direction:column;">
        <select id="hsk-shimeji-skin-select" class="input input-xs" title="Chọn nhân vật thú cưng">
          <option value="white">⚪ Shimeji (Trắng)</option>
          <option value="kuro">⚫ KuroShimeji (Đen)</option>
        </select>
      </div>
    </div>
  `;

  footer.parentNode.insertBefore(box, footer);

  // Toggle accordion open/close
  const toggleBtn = box.querySelector("#hsk-settings-toggle-btn");
  const settingsBody = box.querySelector("#hsk-settings-body");
  const caret = box.querySelector("#hsk-settings-caret");
  toggleBtn.addEventListener("click", () => {
    const isOpen = settingsBody.classList.toggle("hidden") === false;
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    caret.textContent = isOpen ? "▴" : "▾";
  });

  // Gắn khối Tài khoản Học viên (Đăng nhập Email/Google + Hồ sơ) ngay phía trên Tùy chỉnh nhanh
  mountStudentAuthWidget(nav, box);

  const voiceSel = box.querySelector("#hsk-voice-select");
  const rateSel = box.querySelector("#hsk-rate-select");
  const testBtn = box.querySelector("#hsk-voice-test");
  const mascotToggle = box.querySelector("#hsk-mascot-toggle");

  rateSel.value = savedRate;

  function populateVoices() {
    const voices = window.hskGetChineseVoices();
    const saved = localStorage.getItem("hsk_tts_voice") || "auto";
    let html = `<option value="auto">Tự động (Hay nhất)</option>`;
    voices.forEach((v) => {
      const shortName = v.name
        .replace(/^Microsoft\s+/i, "")
        .replace(/\s+Online\s+\(Natural\)/i, " ★")
        .replace(/\s+-\s+Chinese.*$/i, "");
      const label = `${shortName} (${v.lang})`;
      html += `<option value="${window.hskEscapeHTML(v.name)}">${window.hskEscapeHTML(label)}</option>`;
    });
    voiceSel.innerHTML = html;
    voiceSel.value = voices.some((v) => v.name === saved) ? saved : "auto";
  }

  populateVoices();
  if ("speechSynthesis" in window) {
    window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
  }

  voiceSel.addEventListener("change", () => {
    localStorage.setItem("hsk_tts_voice", voiceSel.value);
    window.hskShowToast("Đã đổi giọng đọc tiếng Trung.");
  });

  rateSel.addEventListener("change", () => {
    localStorage.setItem("hsk_tts_rate", rateSel.value);
    window.hskShowToast(`Đã đổi tốc độ đọc: ${rateSel.value}x`);
  });

  testBtn.addEventListener("click", () => {
    window.hskSpeakChinese("你好，欢迎学习汉语！");
  });

  mascotToggle.addEventListener("change", () => {
    const enabled = mascotToggle.checked;
    localStorage.setItem("hsk_mascots_enabled", enabled ? "on" : "off");
    if (window.hskSetMascotsEnabled) {
      window.hskSetMascotsEnabled(enabled);
    }
    window.hskShowToast(enabled ? "Đã bật hoạt ảnh nhân vật." : "Đã tắt hoạt ảnh nhân vật.");
  });

  const shimejiToggle = box.querySelector("#hsk-shimeji-toggle");
  if (shimejiToggle) {
    shimejiToggle.addEventListener("change", () => {
      const enabled = shimejiToggle.checked;
      if (window.hskSetShimejiEnabled) {
        window.hskSetShimejiEnabled(enabled);
      } else {
        localStorage.setItem("hsk_shimeji_enabled", enabled ? "on" : "off");
      }
      window.hskShowToast(enabled ? "Đã bật thú cưng Shimeji." : "Đã tắt thú cưng Shimeji.");
    });
  }

  const shimejiSkinSel = box.querySelector("#hsk-shimeji-skin-select");
  if (shimejiSkinSel) {
    shimejiSkinSel.value = shimejiSkin;
    shimejiSkinSel.addEventListener("change", () => {
      if (window.hskSetShimejiSkin) {
        window.hskSetShimejiSkin(shimejiSkinSel.value);
      } else {
        localStorage.setItem("hsk_shimeji_skin", shimejiSkinSel.value);
      }
    });
  }
}

// Khởi tạo ngăn kéo trượt ☰ trên di động cho mọi trang
window.hskInitDrawer = function () {
  const nav = document.getElementById("app-sidenav") || document.getElementById("teacher-sidenav");
  const backdrop = document.getElementById("sidenav-backdrop");
  const btnOpen = document.getElementById("btn-open-drawer");
  const btnClose = document.getElementById("btn-close-drawer");
  if (nav) mountStudentQuickSettings(nav);
  if (!nav || !backdrop || !btnOpen) return;

  const close = () => {
    nav.classList.remove("open");
    backdrop.classList.remove("open");
  };
  btnOpen.addEventListener("click", () => {
    nav.classList.add("open");
    backdrop.classList.add("open");
  });
  if (btnClose) btnClose.addEventListener("click", close);
  backdrop.addEventListener("click", close);
  nav.querySelectorAll(".sidenav-btn").forEach((b) => b.addEventListener("click", close));
};

// Ghi nhận lượt truy cập + nhịp tim Đang online (Heartbeat 60s, dừng khi ẩn tab)
window.hskGetDeviceId = function () {
  try {
    let id = localStorage.getItem("hsk_device_id");
    if (!id) {
      id = (crypto && crypto.randomUUID ? crypto.randomUUID() : "dev-" + Math.random().toString(36).slice(2) + Date.now().toString(36));
      localStorage.setItem("hsk_device_id", id);
    }
    return id;
  } catch {
    return "dev-" + Math.random().toString(36).slice(2);
  }
};

window.hskTrackVisit = function (pageName) {
  try {
    const deviceId = window.hskGetDeviceId();
    const visitKey = `hsk_visited_${pageName}`;

    async function sendPing(isHeartbeat) {
      if (isHeartbeat && document.hidden) return;
      const headers = { "Content-Type": "application/json" };
      try {
        const { data } = await window.sb.auth.getSession();
        const token = data?.session?.access_token;
        if (token) headers["Authorization"] = `Bearer ${token}`;
      } catch {}

      fetch(`${window.SUPABASE_URL}/functions/v1/log-visit`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          page: pageName,
          device_id: deviceId,
          heartbeat: isHeartbeat,
          screen: `${window.screen.width}x${window.screen.height}`,
          referrer: isHeartbeat ? "" : (document.referrer || "")
        }),
        keepalive: true
      }).catch(() => {});
    }

    const alreadyLogged = Boolean(sessionStorage.getItem(visitKey));
    if (!alreadyLogged) sessionStorage.setItem(visitKey, "1");
    sendPing(alreadyLogged);

    // Heartbeat mỗi 45 giây khi tab đang mở để cập nhật trạng thái Đang online
    if (window._hskHeartbeatTimer) clearInterval(window._hskHeartbeatTimer);
    window._hskHeartbeatTimer = setInterval(() => sendPing(true), 45000);

    if (!window._hskHeartbeatBound) {
      window._hskHeartbeatBound = true;
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) sendPing(true);
      });
      window.addEventListener("hsk-student-auth-changed", () => sendPing(true));
      // Gửi tín hiệu thoát ngay khi đóng tab để trang Giáo viên cập nhật tức thì
      window.addEventListener("pagehide", () => {
        try {
          const blob = new Blob([JSON.stringify({ device_id: deviceId, leave: true })], { type: "text/plain" });
          if (navigator.sendBeacon) {
            navigator.sendBeacon(`${window.SUPABASE_URL}/functions/v1/log-visit`, blob);
          }
        } catch {}
      });
    }
  } catch {}
};

// Tự động nạp linh vật Gấu trúc & Thú cưng Shimeji (bản máy tính) trên tất cả các trang
(function loadPandaMascot() {
  if (!document.getElementById("hsk-panda-script")) {
    const s = document.createElement("script");
    s.id = "hsk-panda-script";
    s.src = "panda.js?v=20261224";
    s.defer = true;
    document.body.appendChild(s);
  }
  if (!document.getElementById("hsk-shimeji-script")) {
    const sh = document.createElement("script");
    sh.id = "hsk-shimeji-script";
    sh.src = "shimeji.js?v=20261224";
    sh.defer = true;
    document.body.appendChild(sh);
  }
})();


// ==================== TÀI KHOẢN HỌC VIÊN (EMAIL + GOOGLE OAUTH) ====================
window.hskCurrentStudent = { user: null, profile: null };

function mountStudentAuthWidget(nav, beforeEl) {
  if (document.getElementById("hsk-student-auth-box")) return;

  const box = document.createElement("div");
  box.id = "hsk-student-auth-box";
  box.className = "sidenav-settings-box sidenav-auth-compact";
  box.innerHTML = `
    <div id="hsk-auth-guest">
      <button type="button" id="hsk-btn-open-auth" class="btn btn-primary btn-xs" style="width:100%; justify-content:center;">👤 Đăng nhập / Đăng ký</button>
    </div>
    <div id="hsk-auth-signed" class="hidden">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
        <div style="min-width:0; flex:1;">
          <div style="display:flex; align-items:center; gap:5px;">
            <strong id="hsk-auth-user-name" style="font-size:12.5px; color:var(--text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">Học viên</strong>
            <span class="badge badge-green" id="hsk-auth-role-badge" style="font-size:10px; padding:1px 5px; flex-shrink:0;">HV</span>
          </div>
          <div id="hsk-auth-user-email" style="font-size:10.5px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"></div>
        </div>
        <div style="display:flex; gap:4px; flex-shrink:0;">
          <button type="button" id="hsk-btn-open-profile" class="btn btn-secondary btn-xs" title="Hồ sơ học viên">Hồ sơ</button>
          <button type="button" id="hsk-btn-student-logout" class="btn btn-ghost btn-xs" style="color:var(--primary);" title="Đăng xuất">Thoát</button>
        </div>
      </div>
    </div>
  `;
  beforeEl.parentNode.insertBefore(box, beforeEl);

  // Lazy-mount Auth & Profile Modal ONLY when user clicks (prevents browser password autofill from leaking into search boxes!)
  function openModal(mode) {
    const existing = document.getElementById("hsk-auth-modal");
    if (existing) existing.remove();

    const isProfile = mode === "profile";
    const modal = document.createElement("div");
    modal.id = "hsk-auth-modal";
    modal.className = "hsk-modal-backdrop";
    modal.innerHTML = `
      <div class="hsk-modal-card" role="dialog" aria-modal="true" aria-labelledby="hsk-modal-title">
        <div class="section-head" style="margin-bottom:12px;">
          <h2 id="hsk-modal-title" style="margin:0; font-size:18px;">${isProfile ? "Hồ sơ Học viên" : "Tài khoản Học viên"}</h2>
          <button type="button" id="hsk-modal-close" class="sidenav-close-btn" style="display:inline-flex;">&times;</button>
        </div>

        <!-- Guest View -->
        <div id="hsk-modal-guest-view" class="${isProfile ? "hidden" : ""}">
          <div class="hsk-modal-tabs">
            <button type="button" class="hsk-mtab active" data-mtab="login">Đăng nhập</button>
            <button type="button" class="hsk-mtab" data-mtab="signup">Đăng ký</button>
            <button type="button" class="hsk-mtab" data-mtab="reset">Quên MK</button>
          </div>

          <form id="hsk-mform-login" onsubmit="return false;">
            <div class="field" style="margin-bottom:10px;">
              <label for="st-login-email">Email</label>
              <input type="email" id="st-login-email" class="input" autocomplete="username" placeholder="hocvien@example.com" />
            </div>
            <div class="field" style="margin-bottom:12px;">
              <label for="st-login-pass">Mật khẩu</label>
              <input type="password" id="st-login-pass" class="input" autocomplete="current-password" placeholder="••••••••" />
            </div>
            <button type="submit" id="st-btn-login" class="btn btn-primary" style="width:100%;">Đăng nhập</button>
          </form>

          <form id="hsk-mform-signup" class="hidden" onsubmit="return false;">
            <div class="field" style="margin-bottom:8px;">
              <label for="st-reg-name">Họ và tên</label>
              <input type="text" id="st-reg-name" class="input" autocomplete="name" placeholder="Ví dụ: Nguyễn Minh Anh" />
            </div>
            <div class="field" style="margin-bottom:8px;">
              <label for="st-reg-class">Lớp (tùy chọn)</label>
              <input type="text" id="st-reg-class" class="input" autocomplete="off" placeholder="Ví dụ: HSK 1 - K12" />
            </div>
            <div class="field" style="margin-bottom:8px;">
              <label for="st-reg-email">Email</label>
              <input type="email" id="st-reg-email" class="input" autocomplete="email" placeholder="hocvien@example.com" />
            </div>
            <div class="field" style="margin-bottom:12px;">
              <label for="st-reg-pass">Mật khẩu (tối thiểu 6 ký tự)</label>
              <input type="password" id="st-reg-pass" class="input" autocomplete="new-password" placeholder="••••••••" />
            </div>
            <button type="submit" id="st-btn-signup" class="btn btn-primary" style="width:100%;">Tạo tài khoản Học viên</button>
          </form>

          <form id="hsk-mform-reset" class="hidden" onsubmit="return false;">
            <p class="muted" style="font-size:13px; margin-bottom:10px;">Nhập Email đã đăng ký, hệ thống sẽ gửi link đặt lại mật khẩu mới.</p>
            <div class="field" style="margin-bottom:12px;">
              <label for="st-reset-email">Email tài khoản</label>
              <input type="email" id="st-reset-email" class="input" autocomplete="email" placeholder="hocvien@example.com" />
            </div>
            <button type="submit" id="st-btn-reset" class="btn btn-primary" style="width:100%;">Gửi link đặt lại mật khẩu</button>
          </form>

          <div class="hsk-divider"><span>hoặc</span></div>
          <button type="button" id="st-btn-google" class="btn btn-secondary" style="width:100%; justify-content:center; gap:8px;">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.4 44 30.1 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Đăng nhập bằng Google
          </button>
          <p id="st-auth-msg" class="tiny-hint" style="margin-top:10px; color:var(--primary);"></p>
        </div>

        <!-- Profile View (Signed In) -->
        <div id="hsk-modal-profile-view" class="${isProfile ? "" : "hidden"}">
          <div class="field" style="margin-bottom:8px;">
            <label for="st-prof-name">Họ và tên (tự điền khi thi)</label>
            <input type="text" id="st-prof-name" class="input" autocomplete="name" />
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label for="st-prof-class">Lớp</label>
            <input type="text" id="st-prof-class" class="input" autocomplete="off" />
          </div>
          <button type="button" id="st-btn-save-prof" class="btn btn-primary btn-sm" style="width:100%; margin-bottom:14px;">Lưu thông tin cá nhân</button>

          <form style="border-top:1px solid var(--border); padding-top:12px;" onsubmit="return false;">
            <div class="field" style="margin-bottom:8px;">
              <label for="st-prof-newpass">Đổi mật khẩu mới (tối thiểu 6 ký tự)</label>
              <input type="password" id="st-prof-newpass" class="input" autocomplete="new-password" placeholder="Nhập mật khẩu mới..." />
            </div>
            <button type="submit" id="st-btn-save-pass" class="btn btn-secondary btn-sm" style="width:100%;">Cập nhật mật khẩu</button>
          </form>
          <p id="st-prof-msg" class="tiny-hint" style="margin-top:10px; color:var(--primary);"></p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    if (isProfile && window.hskCurrentStudent.profile) {
      modal.querySelector("#st-prof-name").value = window.hskCurrentStudent.profile.full_name || "";
      modal.querySelector("#st-prof-class").value = window.hskCurrentStudent.profile.class_name || "";
    }

    const closeModal = () => modal.remove();
    modal.querySelector("#hsk-modal-close").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

    modal.querySelectorAll(".hsk-mtab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.mtab;
        modal.querySelectorAll(".hsk-mtab").forEach((b) => b.classList.toggle("active", b === btn));
        ["login", "signup", "reset"].forEach((t) => {
          modal.querySelector(`#hsk-mform-${t}`).classList.toggle("hidden", t !== tab);
        });
        modal.querySelector("#st-auth-msg").textContent = "";
      });
    });

    modal.querySelector("#st-btn-login").addEventListener("click", async () => {
      const email = modal.querySelector("#st-login-email").value.trim();
      const password = modal.querySelector("#st-login-pass").value;
      const msg = modal.querySelector("#st-auth-msg");
      if (!email || !password) return (msg.textContent = "Vui lòng nhập đầy đủ Email và Mật khẩu.");
      msg.textContent = "Đang đăng nhập...";
      const { error } = await window.sb.auth.signInWithPassword({ email, password });
      if (error) return (msg.textContent = "Đăng nhập thất bại: " + error.message);
      closeModal();
      window.hskShowToast("Đăng nhập thành công!");
    });

    modal.querySelector("#st-btn-signup").addEventListener("click", async () => {
      const full_name = modal.querySelector("#st-reg-name").value.trim();
      const class_name = modal.querySelector("#st-reg-class").value.trim();
      const email = modal.querySelector("#st-reg-email").value.trim();
      const password = modal.querySelector("#st-reg-pass").value;
      const msg = modal.querySelector("#st-auth-msg");
      if (!email || password.length < 6) return (msg.textContent = "Vui lòng nhập Email hợp lệ và mật khẩu tối thiểu 6 ký tự.");
      msg.textContent = "Đang tạo tài khoản...";
      const { data, error } = await window.sb.auth.signUp({
        email,
        password,
        options: { data: { full_name } }
      });
      if (error) return (msg.textContent = "Đăng ký thất bại: " + error.message);
      if (data.session && data.user) {
        if (full_name || class_name) {
          await window.sb.from("profiles").update({ full_name, class_name }).eq("id", data.user.id);
        }
        closeModal();
        window.hskShowToast("Đăng ký và đăng nhập thành công!");
      } else {
        msg.style.color = "var(--secondary, #1f7a4c)";
        msg.textContent = "Đăng ký thành công! Vui lòng mở hộp thư Email để bấm link xác nhận rồi đăng nhập.";
      }
    });

    modal.querySelector("#st-btn-reset").addEventListener("click", async () => {
      const email = modal.querySelector("#st-reset-email").value.trim();
      const msg = modal.querySelector("#st-auth-msg");
      if (!email) return (msg.textContent = "Vui lòng nhập Email tài khoản.");
      msg.textContent = "Đang gửi yêu cầu...";
      const { error } = await window.sb.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) return (msg.textContent = "Lỗi gửi email: " + error.message);
      msg.style.color = "var(--secondary, #1f7a4c)";
      msg.textContent = "Đã gửi link đặt lại mật khẩu! Vui lòng kiểm tra hộp thư Email của bạn.";
    });

    modal.querySelector("#st-btn-google").addEventListener("click", async () => {
      const msg = modal.querySelector("#st-auth-msg");
      const { error } = await window.sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + window.location.pathname }
      });
      if (error) {
        msg.textContent = "Chưa thể đăng nhập Google: " + error.message;
      }
    });

    modal.querySelector("#st-btn-save-prof").addEventListener("click", async () => {
      const user = window.hskCurrentStudent.user;
      if (!user) return;
      const full_name = modal.querySelector("#st-prof-name").value.trim();
      const class_name = modal.querySelector("#st-prof-class").value.trim();
      const { error } = await window.sb.from("profiles").update({ full_name, class_name }).eq("id", user.id);
      if (error) return (modal.querySelector("#st-prof-msg").textContent = "Lỗi lưu: " + error.message);
      window.hskShowToast("Đã cập nhật hồ sơ học viên!");
      refreshStudentAuthUI(user);
      closeModal();
    });

    modal.querySelector("#st-btn-save-pass").addEventListener("click", async () => {
      const p = modal.querySelector("#st-prof-newpass").value;
      const msg = modal.querySelector("#st-prof-msg");
      if (p.length < 6) return (msg.textContent = "Mật khẩu mới tối thiểu 6 ký tự.");
      const { error } = await window.sb.auth.updateUser({ password: p });
      if (error) return (msg.textContent = "Lỗi đổi mật khẩu: " + error.message);
      modal.querySelector("#st-prof-newpass").value = "";
      msg.textContent = "";
      window.hskShowToast("Đã cập nhật mật khẩu mới!");
    });
  }

  box.querySelector("#hsk-btn-open-auth").addEventListener("click", () => openModal("guest"));
  box.querySelector("#hsk-btn-open-profile").addEventListener("click", () => openModal("profile"));
  box.querySelector("#hsk-btn-student-logout").addEventListener("click", async () => {
    await window.sb.auth.signOut();
    window.hskShowToast("Đã đăng xuất.");
  });

  async function refreshStudentAuthUI(user) {
    let profile = null;
    if (user) {
      const { data } = await window.sb
        .from("profiles")
        .select("role, full_name, class_name")
        .eq("id", user.id)
        .maybeSingle();
      profile = data || { role: "student", full_name: user.email?.split("@")[0] || "Học viên", class_name: "" };
    }
    window.hskCurrentStudent = { user, profile };

    const guestEl = box.querySelector("#hsk-auth-guest");
    const signedEl = box.querySelector("#hsk-auth-signed");
    if (user) {
      guestEl.classList.add("hidden");
      signedEl.classList.remove("hidden");
      box.querySelector("#hsk-auth-user-name").textContent = profile.full_name || user.email?.split("@")[0] || "Học viên";
      box.querySelector("#hsk-auth-user-email").textContent = user.email || "";
      const roleBadge = box.querySelector("#hsk-auth-role-badge");
      roleBadge.textContent = profile.role === "teacher" ? "Giáo viên" : "Học viên";
      roleBadge.className = `badge ${profile.role === "teacher" ? "badge-red" : "badge-green"}`;
    } else {
      guestEl.classList.remove("hidden");
      signedEl.classList.add("hidden");
    }

    window.dispatchEvent(new CustomEvent("hsk-student-auth-changed", { detail: { user, profile } }));
  }

  window.sb.auth.getSession().then(({ data }) => refreshStudentAuthUI(data.session?.user || null));
  window.sb.auth.onAuthStateChange((event, session) => {
    refreshStudentAuthUI(session?.user || null);
    if (event === "PASSWORD_RECOVERY" && session?.user) {
      openModal("profile");
      window.hskShowToast("Vui lòng nhập mật khẩu mới ở bên dưới.");
    }
  });
}
