// Hệ thống linh vật Chibi chạy ngẫu nhiên trên cả 5 trang (tối đa 2 nhân vật / lượt)
// Đội hình 9 nhân vật: Gấu trúc Đỏ, Gấu trúc Xanh, Yasuo, Teemo, Evelynn, Jinx, Ezreal, Yuumi, Lux
// - Chạm vào nhân vật hoặc bóng bay: bóng phình to hiện câu cổ vũ tiếng Trung (tự chạy ngang đảo chiều cân bằng)
// - Khi 2 nhân vật gặp nhau ngược chiều: diễn ngẫu nhiên 1 trong 4 tương tác vui nhộn
(() => {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const FALLBACK_MSGS = [
    "加油！(Jiāyóu!) — Cố lên nhé!",
    "你真棒！(Nǐ zhēn bàng!) — Bạn giỏi quá!",
    "每天进步一点点！— Mỗi ngày tiến bộ một chút!",
    "汉语越学越有趣！— Tiếng Trung càng học càng vui!"
  ];

  let messages = [...FALLBACK_MSGS];
  let mascotIntervalSec = 22;
  let globalMascotEnabled = true;
  let userMascotsEnabled = localStorage.getItem("hsk_mascots_enabled") !== "off";
  const isMascotsActive = () => globalMascotEnabled && userMascotsEnabled;

  function syncStudentMascotUI() {
    const chk = document.getElementById("hsk-mascot-toggle");
    if (!chk) return;
    const row = chk.closest(".sidenav-setting-toggle");
    if (row) row.classList.toggle("hidden", !globalMascotEnabled);
  }

  async function loadPandaMessages() {
    try {
      if (!window.sb) return;
      const { data, error } = await window.sb
        .from("panda_messages")
        .select("text")
        .eq("is_active", true)
        .order("created_at", { ascending: true });
      if (!error && data && data.length > 0) {
        messages = data.map((r) => r.text).filter(Boolean);
      }
    } catch {}
  }

  async function loadPandaSettings() {
    try {
      if (!window.sb) return;
      const { data, error } = await window.sb
        .from("app_settings")
        .select("key, value")
        .in("key", ["mascot_interval_sec", "mascot_enabled"]);
      if (!error && data) {
        data.forEach((row) => {
          if (row.key === "mascot_interval_sec") {
            const parsed = parseInt(row.value, 10);
            if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 300) {
              mascotIntervalSec = parsed;
            }
          } else if (row.key === "mascot_enabled") {
            globalMascotEnabled = row.value !== "off";
          }
        });
      }
    } catch {}
    syncStudentMascotUI();
    applyMascotActiveState();
  }

  window.hskReloadPandaMessages = loadPandaMessages;
  window.hskReloadPandaSettings = loadPandaSettings;

  const ROSTER = [
    { id: "yasuo", name: "Yasuo", img: "mascots/yasuo.png", faceDir: -1, color: "#2980b9", light: "#85c1e9", dark: "#1b4f72", soft: "#eef7fc" },
    { id: "yasuo-walk", name: "Yasuo", img: "mascots/yasuo-walk.png", faceDir: -1, color: "#1f618d", light: "#7fb3d5", dark: "#154360", soft: "#ebf5fb" },
    { id: "seraphine", name: "Seraphine", img: "mascots/seraphine.png", faceDir: 1, color: "#e84393", light: "#fd79a8", dark: "#a32262", soft: "#fff0f7" },
    { id: "lux", name: "Lux", img: "mascots/lux.png", faceDir: 1, color: "#d4a017", light: "#f9e79f", dark: "#9a710a", soft: "#fffdf0" },
    { id: "ahri", name: "Ahri", img: "mascots/ahri.png", faceDir: 1, color: "#c0392b", light: "#ff8a80", dark: "#922b21", soft: "#fff5f4" },
    { id: "neko", name: "Mèo Chibi", img: "mascots/neko.png", faceDir: -1, color: "#8e44ad", light: "#d2b4de", dark: "#5b2c6f", soft: "#f8f0fc" },
    { id: "panda-red", name: "Gấu trúc Đỏ", faceDir: 1, color: "#c0392b", light: "#ff8a80", dark: "#9e261e", soft: "#fff5f4" },
    { id: "panda-teal", name: "Gấu trúc Xanh", faceDir: 1, color: "#1f7a4c", light: "#6ee7b7", dark: "#135333", soft: "#eefaf3" }
  ];

  function buildBook(fill, spine = "#f7d794") {
    return `<g transform="translate(4, 39) rotate(-14)">
      <rect x="0" y="0" width="13" height="16" rx="2" fill="${fill}" stroke="#1f1d1a" stroke-width="1.5"/>
      <rect x="2.2" y="1.5" width="2" height="13" fill="${spine}"/>
      <line x1="6" y1="5.5" x2="10.5" y2="5.5" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
      <line x1="6" y1="9" x2="10.5" y2="9" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
    </g>`;
  }

  function buildCharacterSVG(charId) {
    const stringPath = `<path d="M55 44 Q61 26 57 6" fill="none" stroke="#8a7f72" stroke-width="1.6" stroke-linecap="round"/>`;

    if (charId === "panda-red" || charId === "panda-teal") {
      const isTeal = charId === "panda-teal";
      const scarf = isTeal
        ? `<path d="M25 41 Q38 46 51 41 L49 46 Q38 50 27 46 Z" fill="#1f7a4c"/><path d="M43 44 L47 52 L42 53 L39 46 Z" fill="#17613b"/>`
        : "";
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <circle cx="24" cy="22" r="7" fill="#1f1d1a"/><circle cx="52" cy="22" r="7" fill="#1f1d1a"/>
        <ellipse cx="38" cy="51" rx="15" ry="13" fill="#fff" stroke="#1f1d1a" stroke-width="2.4"/>
        ${buildBook(isTeal ? "#1f7a4c" : "#c0392b", isTeal ? "#c6f6d5" : "#f7d794")}
        <ellipse cx="22" cy="49" rx="5" ry="7" transform="rotate(32 22 49)" fill="#1f1d1a"/>
        <ellipse cx="53" cy="46" rx="5" ry="7" transform="rotate(-38 53 46)" fill="#1f1d1a"/>
        <ellipse cx="30" cy="62" rx="5.5" ry="4.5" fill="#1f1d1a"/><ellipse cx="46" cy="62" rx="5.5" ry="4.5" fill="#1f1d1a"/>
        ${scarf}
        <circle cx="38" cy="33" r="16" fill="#fff" stroke="#1f1d1a" stroke-width="2.4"/>
        <ellipse cx="31" cy="33" rx="5" ry="4" transform="rotate(-18 31 33)" fill="#1f1d1a"/>
        <ellipse cx="45" cy="33" rx="5" ry="4" transform="rotate(18 45 33)" fill="#1f1d1a"/>
        <circle cx="31.5" cy="32.5" r="1.6" fill="#fff"/><circle cx="44.5" cy="32.5" r="1.6" fill="#fff"/>
        <ellipse cx="26" cy="37.5" rx="2.8" ry="1.6" fill="#f7a8a2" opacity="0.85"/>
        <ellipse cx="50" cy="37.5" rx="2.8" ry="1.6" fill="#f7a8a2" opacity="0.85"/>
        <ellipse cx="38" cy="37" rx="2.4" ry="1.6" fill="#1f1d1a"/>
        <path d="M35 39.5 Q38 42 41 39.5" fill="none" stroke="#1f1d1a" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "yasuo") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Katana on back -->
        <line x1="16" y1="22" x2="54" y2="56" stroke="#7f8c8d" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="20" cy="25" r="3" fill="#d4a017"/>
        <!-- Ponytail -->
        <path d="M22 22 Q10 14 14 28 Q17 34 24 30 Z" fill="#1b2631"/>
        <!-- Body & blue haori -->
        <rect x="26" y="42" width="24" height="20" rx="8" fill="#2c3e50" stroke="#1f1d1a" stroke-width="2"/>
        <path d="M27 44 L38 56 L49 44" fill="none" stroke="#3498db" stroke-width="3"/>
        ${buildBook("#2980b9", "#d6eaf8")}
        <circle cx="23" cy="49" r="4.5" fill="#f5cba7" stroke="#1f1d1a" stroke-width="1.5"/>
        <circle cx="53" cy="46" r="4.5" fill="#f5cba7" stroke="#1f1d1a" stroke-width="1.5"/>
        <rect x="29" y="60" width="6" height="7" rx="3" fill="#1f1d1a"/><rect x="41" y="60" width="6" height="7" rx="3" fill="#1f1d1a"/>
        <!-- Head -->
        <circle cx="38" cy="30" r="14.5" fill="#fde3cc" stroke="#1f1d1a" stroke-width="2.2"/>
        <!-- Spiky dark hair -->
        <path d="M23 28 Q24 12 38 13 Q52 12 53 28 L49 22 L44 25 L38 19 L32 25 L27 22 Z" fill="#1b2631"/>
        <!-- Nose scar & determined eyes -->
        <circle cx="33" cy="31" r="2" fill="#1f1d1a"/><circle cx="43" cy="31" r="2" fill="#1f1d1a"/>
        <line x1="36" y1="33.5" x2="40" y2="33.5" stroke="#c0392b" stroke-width="1.4"/>
        <path d="M35 37.5 Q38 39 42 37" fill="none" stroke="#1f1d1a" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "teemo") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Body -->
        <ellipse cx="38" cy="52" rx="14" ry="12" fill="#d5a87a" stroke="#1f1d1a" stroke-width="2.2"/>
        <path d="M26 48 Q38 56 50 48 L48 61 Q38 64 28 61 Z" fill="#27ae60"/>
        ${buildBook("#27ae60", "#f9e79f")}
        <circle cx="22" cy="50" r="4.5" fill="#d5a87a" stroke="#1f1d1a" stroke-width="1.6"/>
        <circle cx="53" cy="46" r="4.5" fill="#d5a87a" stroke="#1f1d1a" stroke-width="1.6"/>
        <ellipse cx="31" cy="63" rx="5" ry="3.8" fill="#8e5a2b"/><ellipse cx="45" cy="63" rx="5" ry="3.8" fill="#8e5a2b"/>
        <!-- Ears & Head -->
        <circle cx="23" cy="28" r="5" fill="#c4905c" stroke="#1f1d1a" stroke-width="1.8"/>
        <circle cx="53" cy="28" r="5" fill="#c4905c" stroke="#1f1d1a" stroke-width="1.8"/>
        <circle cx="38" cy="33" r="15" fill="#e6c39c" stroke="#1f1d1a" stroke-width="2.2"/>
        <!-- Green Scout Hat + Red Feather -->
        <path d="M22 27 Q38 11 54 27 Z" fill="#27ae60" stroke="#1f1d1a" stroke-width="2"/>
        <path d="M47 18 Q56 10 58 17 Q53 22 47 18 Z" fill="#e74c3c"/>
        <!-- Goggles on hat -->
        <circle cx="32" cy="23" r="4.2" fill="#f9e79f" stroke="#784212" stroke-width="1.8"/>
        <circle cx="44" cy="23" r="4.2" fill="#f9e79f" stroke="#784212" stroke-width="1.8"/>
        <!-- Happy closed eyes -->
        <path d="M30 34 Q32.5 31.5 35 34" fill="none" stroke="#1f1d1a" stroke-width="2" stroke-linecap="round"/>
        <path d="M41 34 Q43.5 31.5 46 34" fill="none" stroke="#1f1d1a" stroke-width="2" stroke-linecap="round"/>
        <path d="M35 38.5 Q38 41 41 38.5" fill="none" stroke="#1f1d1a" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "evelynn") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Shadow lashers -->
        <path d="M24 52 Q10 42 14 28" fill="none" stroke="#9b59b6" stroke-width="3" stroke-linecap="round"/>
        <path d="M52 52 Q66 40 62 28" fill="none" stroke="#9b59b6" stroke-width="3" stroke-linecap="round"/>
        <!-- Body -->
        <rect x="27" y="43" width="22" height="19" rx="8" fill="#4a235a" stroke="#1f1d1a" stroke-width="2"/>
        ${buildBook("#8e44ad", "#f5b7b1")}
        <circle cx="23" cy="49" r="4.2" fill="#e8daef" stroke="#1f1d1a" stroke-width="1.5"/>
        <circle cx="53" cy="46" r="4.2" fill="#e8daef" stroke="#1f1d1a" stroke-width="1.5"/>
        <rect x="30" y="60" width="5.5" height="7" rx="3" fill="#2c1438"/><rect x="40.5" y="60" width="5.5" height="7" rx="3" fill="#2c1438"/>
        <!-- Head -->
        <circle cx="38" cy="30" r="14.5" fill="#f4ecf7" stroke="#1f1d1a" stroke-width="2.2"/>
        <!-- Magenta-purple hair -->
        <path d="M23 31 Q23 13 38 13 Q53 13 53 31 L48 23 Q38 20 28 24 Z" fill="#8e44ad"/>
        <path d="M35 14 L38 8 L41 14 Z" fill="#e84393"/>
        <!-- Glowing golden eyes -->
        <ellipse cx="33" cy="31" rx="2.6" ry="1.8" fill="#f1c40f" stroke="#1f1d1a" stroke-width="1"/>
        <ellipse cx="43" cy="31" rx="2.6" ry="1.8" fill="#f1c40f" stroke="#1f1d1a" stroke-width="1"/>
        <path d="M35 37 Q38 39.5 41 37" fill="none" stroke="#8e44ad" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "jinx") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Twin long cyan braids -->
        <path d="M24 30 Q14 48 16 64" fill="none" stroke="#00a8ff" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M52 30 Q62 48 60 64" fill="none" stroke="#00a8ff" stroke-width="5.5" stroke-linecap="round"/>
        <!-- Body -->
        <rect x="27" y="43" width="22" height="19" rx="7" fill="#2f3640" stroke="#1f1d1a" stroke-width="2"/>
        <line x1="29" y1="49" x2="47" y2="55" stroke="#e84393" stroke-width="2.5"/>
        ${buildBook("#e84393", "#81ecec")}
        <circle cx="23" cy="49" r="4.2" fill="#fde3cc" stroke="#1f1d1a" stroke-width="1.5"/>
        <circle cx="53" cy="46" r="4.2" fill="#fde3cc" stroke="#1f1d1a" stroke-width="1.5"/>
        <rect x="30" y="60" width="5.5" height="7" rx="3" fill="#e84393"/><rect x="40.5" y="60" width="5.5" height="7" rx="3" fill="#2f3640"/>
        <!-- Head -->
        <circle cx="38" cy="30" r="14.5" fill="#fff0e6" stroke="#1f1d1a" stroke-width="2.2"/>
        <!-- Cyan bangs -->
        <path d="M23 29 Q24 13 38 13 Q52 13 53 29 L47 22 L42 26 L38 20 L33 26 L28 22 Z" fill="#00a8ff"/>
        <!-- Pink eyes & mischievous grin -->
        <circle cx="33" cy="31" r="2.3" fill="#e84393"/><circle cx="43" cy="31" r="2.3" fill="#e84393"/>
        <path d="M33 36.5 Q38 41 43 36.5" fill="none" stroke="#1f1d1a" stroke-width="1.9" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "ez") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Body -->
        <rect x="26" y="42" width="24" height="20" rx="8" fill="#2e86c1" stroke="#1f1d1a" stroke-width="2"/>
        <path d="M33 43 L38 52 L43 43" fill="#f5b041"/>
        ${buildBook("#e67e22", "#fdebd0")}
        <!-- Glowing arcane gauntlet on right hand -->
        <circle cx="23" cy="49" r="4.2" fill="#fde3cc" stroke="#1f1d1a" stroke-width="1.5"/>
        <circle cx="53" cy="46" r="5.2" fill="#5dade2" stroke="#f4d03f" stroke-width="2"/>
        <rect x="29" y="60" width="6" height="7" rx="3" fill="#5d4037"/><rect x="41" y="60" width="6" height="7" rx="3" fill="#5d4037"/>
        <!-- Head -->
        <circle cx="38" cy="30" r="14.5" fill="#fde3cc" stroke="#1f1d1a" stroke-width="2.2"/>
        <!-- Spiky blonde hair -->
        <path d="M23 28 Q23 11 38 12 Q53 11 53 28 L49 20 L43 24 L38 16 L32 24 L27 20 Z" fill="#f4d03f" stroke="#b7950b" stroke-width="1"/>
        <!-- Explorer goggles -->
        <rect x="28" y="19" width="8" height="5" rx="2" fill="#5dade2" stroke="#5d4037" stroke-width="1.5"/>
        <rect x="40" y="19" width="8" height="5" rx="2" fill="#5dade2" stroke="#5d4037" stroke-width="1.5"/>
        <circle cx="33" cy="31" r="2" fill="#2980b9"/><circle cx="43" cy="31" r="2" fill="#2980b9"/>
        <path d="M35 37 Q38 39.5 42 36.5" fill="none" stroke="#1f1d1a" stroke-width="1.7" stroke-linecap="round"/>
      </svg>`;
    }

    if (charId === "yuumi") {
      return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
        ${stringPath}
        <!-- Floating Magic Book beneath Yuumi -->
        <path d="M18 58 Q38 52 58 58 L54 66 Q38 61 22 66 Z" fill="#8e44ad" stroke="#f1c40f" stroke-width="2"/>
        <!-- Cat tail -->
        <path d="M23 50 Q12 42 16 34" fill="none" stroke="#6c5ce7" stroke-width="4" stroke-linecap="round"/>
        <!-- Cute Cat Body -->
        <ellipse cx="38" cy="48" rx="13" ry="10" fill="#a29bfe" stroke="#1f1d1a" stroke-width="2"/>
        <ellipse cx="38" cy="50" rx="8" ry="6" fill="#ffffff"/>
        <circle cx="52" cy="45" r="4" fill="#ffffff" stroke="#1f1d1a" stroke-width="1.5"/>
        <!-- Cat Ears -->
        <path d="M24 25 L21 12 L33 20 Z" fill="#6c5ce7" stroke="#1f1d1a" stroke-width="1.8"/>
        <path d="M52 25 L55 12 L43 20 Z" fill="#6c5ce7" stroke="#1f1d1a" stroke-width="1.8"/>
        <!-- Head -->
        <circle cx="38" cy="31" r="14.5" fill="#6c5ce7" stroke="#1f1d1a" stroke-width="2.2"/>
        <ellipse cx="38" cy="35" rx="11" ry="8.5" fill="#ffffff"/>
        <!-- Glowing forehead gem -->
        <circle cx="38" cy="21" r="3.2" fill="#f1c40f" stroke="#fff" stroke-width="1.2"/>
        <!-- Big cat eyes -->
        <circle cx="32.5" cy="32" r="2.6" fill="#f1c40f" stroke="#1f1d1a" stroke-width="1.1"/>
        <circle cx="43.5" cy="32" r="2.6" fill="#f1c40f" stroke="#1f1d1a" stroke-width="1.1"/>
        <path d="M35 37 Q38 39.5 41 37" fill="none" stroke="#1f1d1a" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    }

    // Lux
    return `<svg viewBox="0 0 76 72" width="64" height="60" xmlns="http://www.w3.org/2000/svg">
      ${stringPath}
      <!-- Blonde back hair -->
      <path d="M23 30 L20 52 L56 52 L53 30 Z" fill="#f7dc6f"/>
      <!-- Demacia silver-gold dress/armor -->
      <rect x="26" y="42" width="24" height="20" rx="8" fill="#ecf0f1" stroke="#1f1d1a" stroke-width="2"/>
      <path d="M34 44 L38 53 L42 44 Z" fill="#d4a017"/>
      ${buildBook("#d4a017", "#ffffff")}
      <circle cx="23" cy="49" r="4.2" fill="#fde3cc" stroke="#1f1d1a" stroke-width="1.5"/>
      <circle cx="53" cy="46" r="4.2" fill="#fde3cc" stroke="#1f1d1a" stroke-width="1.5"/>
      <rect x="30" y="60" width="5.5" height="7" rx="3" fill="#2e86c1"/><rect x="40.5" y="60" width="5.5" height="7" rx="3" fill="#2e86c1"/>
      <!-- Head -->
      <circle cx="38" cy="30" r="14.5" fill="#fff0e6" stroke="#1f1d1a" stroke-width="2.2"/>
      <!-- Blonde bangs + gold headband -->
      <path d="M23 29 Q24 13 38 13 Q52 13 53 29 L47 22 Q38 20 29 23 Z" fill="#f7dc6f"/>
      <path d="M26 20 Q38 15 50 20" fill="none" stroke="#d4a017" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Bright blue eyes & cheerful smile -->
      <circle cx="33" cy="31" r="2.2" fill="#3498db"/><circle cx="43" cy="31" r="2.2" fill="#3498db"/>
      <ellipse cx="28.5" cy="34.5" rx="2.2" ry="1.2" fill="#f7a8a2" opacity="0.8"/>
      <ellipse cx="47.5" cy="34.5" rx="2.2" ry="1.2" fill="#f7a8a2" opacity="0.8"/>
      <path d="M34.5 36.5 Q38 40 41.5 36.5" fill="none" stroke="#1f1d1a" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }

  function createSlot() {
    const wrap = document.createElement("div");
    wrap.className = "hsk-panda-wrap no-print hidden";
    wrap.innerHTML = `
      <div class="hsk-panda-emote hidden zh"></div>
      <div class="hsk-panda-balloon" role="status" aria-live="polite">
        <div class="balloon-gloss"></div>
        <div class="balloon-viewport">
          <span class="balloon-text zh"></span>
        </div>
        <div class="balloon-knot"></div>
      </div>
      <button class="hsk-panda-actor" type="button" title="Chạm vào để thổi phồng bóng bay cổ vũ!" aria-label="Nhân vật cổ vũ"></button>
    `;
    document.body.appendChild(wrap);

    const p = {
      charMeta: ROSTER[0],
      wrap,
      actor: wrap.querySelector(".hsk-panda-actor"),
      balloon: wrap.querySelector(".hsk-panda-balloon"),
      textEl: wrap.querySelector(".balloon-text"),
      emote: wrap.querySelector(".hsk-panda-emote"),
      active: false,
      reading: false,
      busy: false,
      x: -80,
      y: 0,
      rot: 0,
      dir: 1,
      speed: 1.2,
      bubbleTimer: null,
      emoteTimer: null
    };

    p.applyTheme = (meta) => {
      p.charMeta = meta;
      if (meta.img) {
        p.actor.innerHTML = `<img class="hsk-mascot-img" src="${meta.img}" alt="${meta.name}" draggable="false" />`;
      } else {
        p.actor.innerHTML = buildCharacterSVG(meta.id);
      }
      p.actor.title = `${meta.name} — Chạm để thổi phồng bóng bay cổ vũ!`;
      p.balloon.style.setProperty("--bl-color", meta.color);
      p.balloon.style.setProperty("--bl-light", meta.light);
      p.balloon.style.setProperty("--bl-dark", meta.dark);
      p.balloon.style.setProperty("--bl-soft", meta.soft);
    };

    p.alignBalloon = () => {
      if (!p.balloon.classList.contains("inflated")) {
        p.balloon.style.left = p.dir === 1 ? "40px" : "8px";
        p.balloon.style.right = "auto";
        p.balloon.style.transform = "";
      }
    };

    p.renderTransform = () => {
      const flip = p.dir * (p.charMeta.faceDir || 1);
      p.wrap.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      p.actor.style.transform = `scaleX(${flip}) rotate(${p.rot}deg)`;
    };

    p.showEmote = (txt, ms = 1400) => {
      p.emote.textContent = txt;
      p.emote.classList.remove("hidden");
      clearTimeout(p.emoteTimer);
      p.emoteTimer = setTimeout(() => p.emote.classList.add("hidden"), ms);
    };

    p.inflateBalloon = () => {
      if (!messages.length || p.busy) return;
      const msg = messages[Math.floor(Math.random() * messages.length)];

      p.textEl.classList.remove("marquee");
      p.textEl.style.removeProperty("--scroll-dist");
      p.textEl.style.removeProperty("--scroll-dur");
      p.textEl.textContent = msg;
      p.balloon.classList.add("inflated");

      const vw = window.innerWidth;
      if (p.x < 110) {
        p.balloon.style.left = "0px";
        p.balloon.style.right = "auto";
        p.balloon.style.transform = "none";
      } else if (p.x > vw - 180) {
        p.balloon.style.left = "auto";
        p.balloon.style.right = "0px";
        p.balloon.style.transform = "none";
      } else {
        p.balloon.style.left = "50%";
        p.balloon.style.right = "auto";
        p.balloon.style.transform = "translateX(-50%)";
      }

      p.reading = true;
      p.actor.classList.remove("walking");

      let holdMs = 4500;
      requestAnimationFrame(() => {
        const vp = p.balloon.querySelector(".balloon-viewport");
        if (vp) {
          const overflow = p.textEl.scrollWidth - vp.clientWidth;
          if (overflow > 6) {
            const dist = overflow + 4;
            const durSec = Math.max(5.5, Math.min(12, (dist / 42) * 2 + 2.4));
            p.textEl.style.setProperty("--scroll-dist", `-${dist}px`);
            p.textEl.style.setProperty("--scroll-dur", `${durSec.toFixed(2)}s`);
            p.textEl.classList.add("marquee");
            holdMs = Math.round((durSec + 0.8) * 1000);
          }
        }

        clearTimeout(p.bubbleTimer);
        p.bubbleTimer = setTimeout(() => {
          p.balloon.classList.remove("inflated");
          p.textEl.classList.remove("marquee");
          p.textEl.textContent = "";
          p.alignBalloon();
          p.reading = false;
          if (p.active && !p.busy) p.actor.classList.add("walking");
        }, holdMs);
      });
    };

    p.spawn = (meta, dir, speed) => {
      p.applyTheme(meta);
      p.active = true;
      p.reading = false;
      p.busy = false;
      p.dir = dir;
      p.speed = speed;
      p.x = dir === 1 ? -76 : window.innerWidth + 14;
      p.y = 0;
      p.rot = 0;
      p.balloon.classList.remove("inflated");
      p.textEl.classList.remove("marquee");
      p.textEl.textContent = "";
      p.emote.classList.add("hidden");
      p.alignBalloon();
      p.wrap.classList.remove("hidden");
      p.actor.classList.add("walking");
      p.renderTransform();
    };

    p.despawn = () => {
      p.active = false;
      p.reading = false;
      p.busy = false;
      p.y = 0;
      p.rot = 0;
      p.actor.classList.remove("walking", "panda-duck", "panda-hop", "panda-bonk");
      p.balloon.classList.remove("inflated");
      p.emote.classList.add("hidden");
      p.wrap.classList.add("hidden");
    };

    p.actor.addEventListener("click", (e) => {
      e.stopPropagation();
      p.inflateBalloon();
    });
    p.balloon.addEventListener("click", (e) => {
      e.stopPropagation();
      p.inflateBalloon();
    });

    return p;
  }

  // Tối đa 2 nhân vật xuất hiện cùng lúc
  const slotA = createSlot();
  const slotB = createSlot();
  const slots = [slotA, slotB];

  let rafId = null;
  let nextWaveTimer = null;
  let interactedThisWave = false;
  let firstWave = true;

  function triggerInteraction(a, b) {
    interactedThisWave = true;
    a.busy = true;
    b.busy = true;
    a.actor.classList.remove("walking");
    b.actor.classList.remove("walking");

    const choice = Math.floor(Math.random() * 4);

    if (choice === 0) {
      a.showEmote("💥 哎呀!", 1300);
      b.showEmote("💫 痛!", 1300);
      a.actor.classList.add("panda-bonk");
      b.actor.classList.add("panda-bonk");
      const startA = a.x;
      const startB = b.x;
      const t0 = performance.now();
      const dur = 1100;
      const anim = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        const recoil = Math.sin(t * Math.PI) * 18;
        a.x = startA - a.dir * recoil;
        b.x = startB - b.dir * recoil;
        a.renderTransform();
        b.renderTransform();
        if (t < 1) requestAnimationFrame(anim);
        else finish();
      };
      requestAnimationFrame(anim);
    } else if (choice === 1) {
      const [thrower, victim] = Math.random() < 0.5 ? [a, b] : [b, a];
      thrower.showEmote("🌪️ 哈撒给!", 1300);
      victim.showEmote("💨 飞啦!", 1500);
      const vStartX = victim.x;
      const throwDist = 96;
      const t0 = performance.now();
      const dur = 950;
      const anim = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        victim.x = vStartX + thrower.dir * throwDist * t;
        victim.y = -Math.sin(t * Math.PI) * 48;
        victim.rot = thrower.dir * 360 * t;
        victim.renderTransform();
        if (t < 1) requestAnimationFrame(anim);
        else {
          victim.y = 0;
          victim.rot = 0;
          victim.renderTransform();
          finish();
        }
      };
      requestAnimationFrame(anim);
    } else if (choice === 2) {
      a.showEmote("🙌 加油!", 1400);
      b.showEmote("❤️ 你好!", 1400);
      a.actor.classList.add("panda-hop");
      b.actor.classList.add("panda-hop");
      setTimeout(finish, 1250);
    } else {
      const [ducker, leaper] = Math.random() < 0.5 ? [a, b] : [b, a];
      ducker.actor.classList.add("panda-duck");
      leaper.showEmote("✨ 跳!", 1200);
      const lStartX = leaper.x;
      const leapDist = 86;
      const t0 = performance.now();
      const dur = 850;
      const anim = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        leaper.x = lStartX + leaper.dir * leapDist * t;
        leaper.y = -Math.sin(t * Math.PI) * 46;
        leaper.renderTransform();
        if (t < 1) requestAnimationFrame(anim);
        else {
          leaper.y = 0;
          leaper.renderTransform();
          finish();
        }
      };
      requestAnimationFrame(anim);
    }

    function finish() {
      a.actor.classList.remove("panda-bonk", "panda-hop", "panda-duck");
      b.actor.classList.remove("panda-bonk", "panda-hop", "panda-duck");
      a.busy = false;
      b.busy = false;
      if (a.active && !a.reading) a.actor.classList.add("walking");
      if (b.active && !b.reading) b.actor.classList.add("walking");
    }
  }

  function tick() {
    let anyActive = false;

    for (const p of slots) {
      if (!p.active) continue;
      anyActive = true;
      if (!p.reading && !p.busy) {
        p.x += p.dir * p.speed;
        p.renderTransform();
      }
      const offscreen = (p.dir === 1 && p.x > window.innerWidth + 36) || (p.dir === -1 && p.x < -100);
      if (offscreen) p.despawn();
    }

    if (
      !interactedThisWave &&
      slotA.active &&
      slotB.active &&
      !slotA.reading &&
      !slotB.reading &&
      !slotA.busy &&
      !slotB.busy &&
      slotA.dir !== slotB.dir &&
      Math.abs(slotA.x - slotB.x) < 54
    ) {
      triggerInteraction(slotA, slotB);
    }

    if (anyActive) {
      rafId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafId);
      rafId = null;
      if (isMascotsActive()) {
        const baseMs = mascotIntervalSec * 1000;
        const jitterMs = baseMs * (0.85 + Math.random() * 0.3);
        scheduleNextWave(jitterMs);
      }
    }
  }

  function pickRandomChars(count) {
    const pool = [...ROSTER];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
  }

  function startWave() {
    if (!isMascotsActive()) return;
    interactedThisWave = false;
    const isDuo = firstWave || Math.random() < 0.65;
    firstWave = false;

    if (isDuo) {
      const [c1, c2] = pickRandomChars(2);
      const aDir = Math.random() < 0.5 ? 1 : -1;
      slotA.spawn(c1, aDir, 1.15 + Math.random() * 0.45);
      slotB.spawn(c2, -aDir, 1.15 + Math.random() * 0.45);
    } else {
      const [c1] = pickRandomChars(1);
      slotA.spawn(c1, Math.random() < 0.5 ? 1 : -1, 1.1 + Math.random() * 0.5);
    }

    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function scheduleNextWave(delayMs) {
    clearTimeout(nextWaveTimer);
    if (!isMascotsActive()) return;
    nextWaveTimer = setTimeout(startWave, delayMs);
  }

  function applyMascotActiveState() {
    if (!isMascotsActive()) {
      clearTimeout(nextWaveTimer);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (typeof slots !== "undefined") {
        for (const p of slots) {
          if (p.active) p.despawn();
        }
      }
    } else if (!rafId) {
      scheduleNextWave(1500);
    }
  }

  window.hskSetMascotsEnabled = function (enabled) {
    userMascotsEnabled = Boolean(enabled);
    applyMascotActiveState();
  };

  Promise.all([loadPandaMessages(), loadPandaSettings()]).then(() => {
    if (isMascotsActive()) scheduleNextWave(2500);
  });
})();
