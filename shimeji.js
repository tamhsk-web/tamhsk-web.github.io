// Thú cưng ảo Shimeji bản máy tính (>= 1024px có chuột)
// Nhân vật: ⚪ Shimeji (Trắng - mặc định) & ⚫ KuroShimeji (Đen) — đủ 42 khung hình chuẩn Shimeji-ee
// Tính năng:
// - Leo trèo dọc 4 đường viền đỏ: mép phải Sidebar, cạnh trái/phải khung nội dung, mép phải màn hình & trần
// - Hoạt ảnh ngồi / co chân / đung đưa chân khi ở trong ô màu xanh lá (phía trên khung Đăng nhập Sidebar)
// - Khi leo hoặc lại gần Logo & các mục menu trên Sidebar: tự động bật hiệu ứng phát sáng viền
// - Đa dạng động tác: Walk, Dash (chạy nhanh), Tripping (vấp ngã), Creep (bò), Sprawl (nằm ườn),
//   Sit, SitWithLegsUp, Dangle, SpinHead, ClimbWall, ClimbCeiling, Jump, PullUp, Divide, Drag & Throw
(() => {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const isDesktop = () =>
    window.innerWidth >= 1024 &&
    (!window.matchMedia || window.matchMedia("(pointer: fine)").matches);

  const FALLBACK_QUOTES = [
    "加油！(Jiāyóu!) — Cố lên nhé!",
    "你真棒！(Nǐ zhēn bàng!) — Bạn giỏi lắm!",
    "每天进步一点点！— Mỗi ngày tiến bộ một chút!",
    "汉语越学越有趣！— Tiếng Trung càng học càng vui!"
  ];

  const SKINS = ["white", "kuro"];
  const SKIN_LABELS = {
    white: "⚪ Shimeji (Trắng)",
    kuro: "⚫ KuroShimeji (Đen)"
  };

  // Full Shimeji-ee frame sequences from conf/actions.xml
  const ANIMS = {
    stand: { frames: [1], fps: 2 },
    walk: { frames: [1, 2, 1, 3], fps: 7 },
    dash: { frames: [1, 2, 1, 3], fps: 13 },
    creep: { frames: [20, 21], fps: 4 },
    sprawl: { frames: [21], fps: 2 },
    trip: { frames: [18, 19, 20, 20, 1], fps: 6 },
    sit: { frames: [11], fps: 2 },
    sitLookUp: { frames: [26], fps: 2 },
    legsUp: { frames: [30], fps: 2 },
    dangle: { frames: [31, 32, 33, 32], fps: 5 },
    spinHead: { frames: [11, 15, 16, 17, 26, 27, 28, 29, 11], fps: 7 },
    climbWall: { frames: [12, 13, 14, 13], fps: 6 },
    climbCeiling: { frames: [23, 24, 25, 24], fps: 6 },
    jump: { frames: [22], fps: 4 },
    fall: { frames: [4], fps: 4 },
    bounce: { frames: [18, 19, 18, 1], fps: 8 },
    pullUp: { frames: [38, 39, 40, 41, 1], fps: 5 },
    divide: { frames: [42, 43, 44, 45, 46, 1], fps: 4 }
  };

  let quotes = [...FALLBACK_QUOTES];
  let shimejiRestMin = 5; // Mặc định nghỉ 5 phút sau 1 vòng đi qua-lại màn hình
  let globalShimejiEnabled = true;
  let userShimejiEnabled = localStorage.getItem("hsk_shimeji_enabled") !== "off";
  const isShimejiActive = () => globalShimejiEnabled && userShimejiEnabled;
  const savedSkin = localStorage.getItem("hsk_shimeji_skin");
  let skin = savedSkin === "kuro" ? "kuro" : "white";
  let mounted = false;

  function syncStudentShimejiUI() {
    const chk = document.getElementById("hsk-shimeji-toggle");
    const sel = document.getElementById("hsk-shimeji-skin-select");
    if (chk) {
      const row = chk.closest(".sidenav-setting-toggle");
      if (row) row.classList.toggle("hidden", !globalShimejiEnabled);
    }
    if (sel) {
      const row = sel.closest(".sidenav-setting-row");
      if (row) row.classList.toggle("hidden", !globalShimejiEnabled);
    }
  }

  // Đếm hành trình qua-lại màn hình (trái -> phải -> trái hoặc ngược lại = 1 vòng)
  let lastEdgeSide = null; // "left" | "right"
  let edgeCrossings = 0;

  const PET_SIZE = 86;
  let x = Math.max(260, window.innerWidth - 180);
  let y = 0; // 0 = floor (bottom), window.innerHeight - PET_SIZE = ceiling (top)
  let vx = 0;
  let vy = 0;
  let dir = -1; // -1 left (native PNG direction), 1 right (flipped)
  let state = "sit";
  let activeRail = null; // { id, x, flip, minY, maxY }
  let targetRail = null;
  let currentAnim = "sit";
  let animElapsed = 0;
  let lastSrc = "";
  let stateUntil = 0;
  let rafId = null;
  let lastTs = 0;
  let bubbleTimer = null;

  // Layout geometry cache (red rails, green zone, red-boxed menu targets)
  let rails = [];
  let greenZone = null; // { x, y, rect }
  let glowTargets = []; // [{ el, rect }]
  let lastMeasureAt = 0;

  // Drag state
  let isPointerDown = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let draggedDist = 0;
  let lastMouseX = 0;
  let dragVx = 0;

  let stageEl = null;
  let actorEl = null;
  let imgEl = null;
  let bubbleEl = null;

  function preloadSkin(skinName) {
    const core = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 38, 39, 40, 41, 42, 43, 44, 45, 46];
    core.forEach((n) => {
      const i = new Image();
      i.src = `shimeji/${skinName}/shime${n}.png`;
    });
  }

  async function loadQuotes() {
    try {
      if (!window.sb) return;
      const { data, error } = await window.sb
        .from("panda_messages")
        .select("text")
        .eq("is_active", true);
      if (!error && data && data.length > 0) {
        quotes = data.map((r) => r.text).filter(Boolean);
      }
    } catch {}
  }

  async function loadShimejiSettings() {
    try {
      if (!window.sb) return;
      const { data, error } = await window.sb
        .from("app_settings")
        .select("key, value")
        .in("key", ["shimeji_rest_min", "shimeji_enabled"]);
      if (!error && data) {
        data.forEach((row) => {
          if (row.key === "shimeji_rest_min") {
            const parsed = parseFloat(row.value);
            if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 60) {
              shimejiRestMin = parsed;
            }
          } else if (row.key === "shimeji_enabled") {
            globalShimejiEnabled = row.value !== "off";
          }
        });
      }
    } catch {}
    syncStudentShimejiUI();
    if (isShimejiActive() && isDesktop()) {
      if (!mounted) mount();
    } else if (mounted) {
      unmount();
    }
  }
  window.hskReloadShimejiSettings = loadShimejiSettings;

  function measureLayout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const maxY = Math.max(0, H - PET_SIZE);
    const nextRails = [];

    const nav = document.getElementById("app-sidenav") || document.getElementById("teacher-sidenav");
    const navVisible = nav && !nav.classList.contains("hidden") && nav.getBoundingClientRect().width > 80;

    if (navVisible) {
      const nr = nav.getBoundingClientRect();
      // Anchor for green sitting box (right above Account box / Footer on Sidebar)
      const anchor =
        document.getElementById("hsk-student-auth-box") ||
        document.getElementById("hsk-student-settings") ||
        nav.querySelector(".sidenav-footer");

      let greenMinY = 0;
      if (anchor) {
        const ar = anchor.getBoundingClientRect();
        if (ar.top > 120 && ar.top < H - 20) {
          greenMinY = Math.max(0, Math.round(H - ar.top - 10));
          greenZone = {
            x: Math.max(4, Math.round(nr.right - PET_SIZE - 4)),
            y: greenMinY,
            topLineY: ar.top
          };
        } else {
          greenZone = null;
        }
      } else {
        greenZone = null;
      }

      // Red rail #1: Right border of Sidebar (facing right towards border -> flip = -1)
      nextRails.push({
        id: "sidebar-right",
        x: Math.max(0, Math.round(nr.right - PET_SIZE * 0.78)),
        flip: -1,
        minY: greenZone ? greenZone.y : 0,
        maxY
      });

      // Cache red-boxed Sidebar items for proximity glow
      const items = nav.querySelectorAll(".sidenav-brand .brand, .sidenav-links .sidenav-btn");
      glowTargets = Array.from(items).map((el) => ({ el, rect: el.getBoundingClientRect() }));
    } else {
      greenZone = null;
      glowTargets = [];
    }

    // Red rails #2 & #3: Left & Right edges of center content card (.teacher-shell-main .card)
    const mainCard = document.querySelector(".teacher-shell-main .card:not(.hidden)");
    if (mainCard) {
      const cr = mainCard.getBoundingClientRect();
      if (cr.width > 300) {
        // Left edge of content card (clings on outside left, facing right into card -> flip = -1)
        const cardLeftX = Math.max(0, Math.round(cr.left - PET_SIZE * 0.76));
        if (!navVisible || cardLeftX > (nav.getBoundingClientRect().right - 10)) {
          nextRails.push({
            id: "card-left",
            x: cardLeftX,
            flip: -1,
            minY: 0,
            maxY
          });
        }
        // Right edge of content card (clings on outside right, facing left into card -> flip = 1)
        const cardRightX = Math.min(W - PET_SIZE, Math.round(cr.right - PET_SIZE * 0.24));
        if (W - cr.right > 40) {
          nextRails.push({
            id: "card-right",
            x: cardRightX,
            flip: 1,
            minY: 0,
            maxY
          });
        }
      }
    }

    // Red rail #4: Right edge of browser window (facing right -> flip = -1)
    nextRails.push({
      id: "screen-right",
      x: Math.max(0, Math.round(W - PET_SIZE * 0.78)),
      flip: -1,
      minY: 0,
      maxY
    });

    rails = nextRails;
    lastMeasureAt = performance.now();
  }

  function clearAllGlow() {
    for (const t of glowTargets) {
      t.el.classList.remove("shimeji-near-glow");
    }
  }

  function updateProximityGlow() {
    if (glowTargets.length === 0) return;
    const cx = x + PET_SIZE * 0.5;
    const cy = window.innerHeight - y - PET_SIZE * 0.5;
    const THRESHOLD = 86;

    for (const t of glowTargets) {
      const r = t.rect;
      const nearX = Math.max(r.left, Math.min(cx, r.right));
      const nearY = Math.max(r.top, Math.min(cy, r.bottom));
      const dist = Math.hypot(cx - nearX, cy - nearY);
      t.el.classList.toggle("shimeji-near-glow", dist < THRESHOLD);
    }
  }

  function setImgSrc(url) {
    if (!imgEl || lastSrc === url) return;
    lastSrc = url;
    imgEl.src = url;
  }

  function setAnim(name) {
    if (currentAnim === name) return;
    currentAnim = name;
    animElapsed = 0;
  }

  function showBubble(text, ms = 4200) {
    if (!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      if (bubbleEl) bubbleEl.classList.remove("show");
    }, ms);
  }

  function isQuizActive() {
    const qp = document.getElementById("quiz-panel");
    return Boolean(qp && !qp.classList.contains("hidden"));
  }

  function enterCornerRest(now) {
    edgeCrossings = 0;
    lastEdgeSide = null;
    activeRail = null;
    targetRail = null;
    vx = 0;
    vy = 0;
    if (greenZone) {
      x = greenZone.x;
      y = greenZone.y;
      dir = -1;
    } else {
      x = Math.max(0, window.innerWidth - PET_SIZE - 16);
      y = 0;
      dir = -1;
    }
    state = "rest-corner";
    setAnim(Math.random() < 0.5 ? "sit" : "dangle");
    const restMs = Math.max(0, shimejiRestMin) * 60 * 1000;
    stateUntil = now + (restMs > 0 ? restMs : 4000);
  }

  function trackScreenCrossing(now) {
    if (shimejiRestMin <= 0) return false;
    const leftBound = greenZone ? greenZone.x + 90 : 180;
    const rightBound = Math.max(leftBound + 120, window.innerWidth - PET_SIZE - 120);

    let side = null;
    if (x <= leftBound) side = "left";
    else if (x >= rightBound) side = "right";

    if (side && side !== lastEdgeSide) {
      if (lastEdgeSide !== null) {
        edgeCrossings += 1;
      }
      lastEdgeSide = side;
      if (edgeCrossings >= 2) {
        // Đã hoàn thành đủ 1 vòng (bên này -> bên kia -> bên này) -> ngồi góc nghỉ ngơi!
        enterCornerRest(now);
        return true;
      }
    }
    return false;
  }

  function enterGreenZoneSit(now) {
    if (!greenZone) {
      pickNextState(now);
      return;
    }
    x = greenZone.x;
    y = greenZone.y;
    vx = 0;
    vy = 0;
    dir = -1;
    activeRail = null;
    state = "sit-green";
    const sitChoice = Math.random();
    if (sitChoice < 0.35) setAnim("dangle");
    else if (sitChoice < 0.65) setAnim("legsUp");
    else if (sitChoice < 0.85) setAnim("sit");
    else setAnim("spinHead");
    stateUntil = now + 5000 + Math.random() * 3500;
  }

  function startClimbRail(rail, now, startFromTop = false) {
    activeRail = rail;
    x = rail.x;
    vx = 0;
    state = "climb-rail";
    setAnim("climbWall");
    if (startFromTop) {
      vy = -(56 + Math.random() * 24);
    } else {
      vy = 58 + Math.random() * 26;
    }
    stateUntil = now + 4500 + Math.random() * 3500;
  }

  function pickNextState(now) {
    activeRail = null;
    targetRail = null;
    const r = Math.random();

    if (r < 0.20) {
      // Walk along floor
      state = "walk";
      dir = Math.random() < 0.5 ? -1 : 1;
      vx = dir * (68 + Math.random() * 40);
      setAnim("walk");
      stateUntil = now + 3200 + Math.random() * 3500;
    } else if (r < 0.30) {
      // Fast Dash (with a fun chance to trip!)
      state = "dash";
      dir = Math.random() < 0.5 ? -1 : 1;
      vx = dir * 155;
      setAnim("dash");
      stateUntil = now + 1800 + Math.random() * 1400;
    } else if (r < 0.38) {
      // Creep / Crawl
      state = "creep";
      dir = Math.random() < 0.5 ? -1 : 1;
      vx = dir * 32;
      setAnim("creep");
      stateUntil = now + 2600 + Math.random() * 2000;
    } else if (r < 0.50) {
      // Sit / Dangle / Sprawl / SpinHead
      state = "idle";
      vx = 0;
      const sub = Math.random();
      if (sub < 0.3) setAnim("sit");
      else if (sub < 0.55) setAnim("dangle");
      else if (sub < 0.78) setAnim("sprawl");
      else setAnim("spinHead");
      stateUntil = now + 2800 + Math.random() * 2600;
    } else if (r < 0.60) {
      // PullUp or Divide playful action
      state = "idle";
      vx = 0;
      setAnim(Math.random() < 0.5 ? "pullUp" : "divide");
      stateUntil = now + 1800;
    } else if (rails.length > 0) {
      // Pick one of the 4 red vertical rails to walk to & climb (prioritize sidebar-right slightly!)
      let chosen = rails[Math.floor(Math.random() * rails.length)];
      const sbRail = rails.find((rl) => rl.id === "sidebar-right");
      if (sbRail && Math.random() < 0.42) chosen = sbRail;

      targetRail = chosen;
      if (Math.abs(x - chosen.x) < 14) {
        if (chosen.id === "sidebar-right" && greenZone) {
          y = Math.max(y, greenZone.y);
        }
        startClimbRail(chosen, now, false);
      } else {
        state = "to-rail";
        dir = chosen.x > x ? 1 : -1;
        vx = dir * 110;
        setAnim("walk");
        stateUntil = now + 8000;
      }
    }
  }

  function renderPosition() {
    if (!actorEl || !imgEl) return;
    const maxX = Math.max(0, window.innerWidth - PET_SIZE);
    const maxY = Math.max(0, window.innerHeight - PET_SIZE);
    x = Math.min(maxX, Math.max(0, x));
    y = Math.min(maxY, Math.max(0, y));

    actorEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(-y)}px, 0)`;

    let flip = dir === 1 ? -1 : 1;
    if (state === "climb-rail" && activeRail) {
      flip = activeRail.flip;
    }
    imgEl.style.transform = `scaleX(${flip})`;
    actorEl.classList.toggle("is-dragging", state === "drag");

    if (bubbleEl) {
      if (y > window.innerHeight - 160) {
        bubbleEl.style.bottom = "auto";
        bubbleEl.style.top = `${PET_SIZE + 4}px`;
      } else {
        bubbleEl.style.top = "auto";
        bubbleEl.style.bottom = `${PET_SIZE + 4}px`;
      }
      if (x < 130) {
        bubbleEl.style.left = "0px";
        bubbleEl.style.right = "auto";
        bubbleEl.style.transform = "none";
      } else if (x > window.innerWidth - 190) {
        bubbleEl.style.left = "auto";
        bubbleEl.style.right = "0px";
        bubbleEl.style.transform = "none";
      } else {
        bubbleEl.style.left = "50%";
        bubbleEl.style.right = "auto";
        bubbleEl.style.transform = "translateX(-50%)";
      }
    }
  }

  function loop(ts) {
    if (!mounted || !isShimejiActive()) {
      rafId = null;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (ts - lastMeasureAt > 1200) {
      measureLayout();
    }

    const hiddenQuiz = isQuizActive();
    if (stageEl) {
      stageEl.classList.toggle("shimeji-exam-hidden", hiddenQuiz);
    }
    if (hiddenQuiz) {
      clearAllGlow();
    }

    if (!document.hidden && !hiddenQuiz) {
      const maxX = Math.max(0, window.innerWidth - PET_SIZE);
      const maxY = Math.max(0, window.innerHeight - PET_SIZE);

      if (state === "walk" || state === "creep" || state === "dash") {
        x += vx * dt;
        if (x <= 2) {
          x = 2;
          dir = 1;
          vx = Math.abs(vx);
        } else if (x >= maxX - 2) {
          x = maxX - 2;
          dir = -1;
          vx = -Math.abs(vx);
        }
        if (!trackScreenCrossing(ts) && ts >= stateUntil) {
          if (state === "dash" && Math.random() < 0.45) {
            state = "trip";
            vx = dir * 35;
            setAnim("trip");
            stateUntil = ts + 850;
          } else {
            pickNextState(ts);
          }
        }
      } else if (state === "rest-corner") {
        if (greenZone) {
          x = greenZone.x;
          y = greenZone.y;
        }
        if (ts >= stateUntil) {
          pickNextState(ts);
        }
      } else if (state === "trip") {
        x += vx * dt;
        vx *= 0.92;
        if (ts >= stateUntil) pickNextState(ts);
      } else if (state === "to-rail" && targetRail) {
        x += vx * dt;
        const reached = (vx > 0 && x >= targetRail.x) || (vx < 0 && x <= targetRail.x);
        if (reached) {
          x = targetRail.x;
          if (targetRail.id === "sidebar-right" && greenZone) {
            // Hop cleanly into green zone first, then either sit or climb up Sidebar!
            if (Math.random() < 0.5) {
              enterGreenZoneSit(ts);
            } else {
              y = greenZone.y;
              startClimbRail(targetRail, ts, false);
            }
          } else {
            startClimbRail(targetRail, ts, false);
          }
        } else if (ts >= stateUntil) {
          pickNextState(ts);
        }
      } else if (state === "climb-rail" && activeRail) {
        x = activeRail.x;
        y += vy * dt;

        // Reached top edge -> climb across ceiling or climb back down
        if (y >= activeRail.maxY - 2 && vy > 0) {
          y = activeRail.maxY;
          if (Math.random() < 0.55) {
            dir = x < window.innerWidth / 2 ? 1 : -1;
            vx = dir * 58;
            vy = 0;
            activeRail = null;
            state = "climb-ceiling";
            setAnim("climbCeiling");
            stateUntil = ts + 4200 + Math.random() * 3500;
          } else {
            vy = -58;
            stateUntil = ts + 5000;
          }
        } else if (y <= activeRail.minY + 2 && vy < 0) {
          // Reached bottom of this rail
          y = activeRail.minY;
          if (activeRail.id === "sidebar-right" && greenZone) {
            enterGreenZoneSit(ts);
          } else {
            pickNextState(ts);
          }
        } else if (ts >= stateUntil) {
          if (activeRail.id === "sidebar-right" && Math.random() < 0.5) {
            // Climb down towards green zone!
            vy = -60;
            stateUntil = ts + 6000;
          } else {
            // Jump off rail towards center!
            dir = activeRail.x < window.innerWidth / 2 ? 1 : -1;
            vx = dir * 125;
            vy = 200;
            activeRail = null;
            state = "fall";
            setAnim("jump");
          }
        }
      } else if (state === "climb-ceiling") {
        x += vx * dt;
        if (trackScreenCrossing(ts)) {
          // resting in corner
        } else {
          // Option to drop onto another red rail from ceiling!
          const hitRail = rails.find((rl) => Math.abs(x - rl.x) < 10 && Math.random() < 0.04);
          if (hitRail) {
            startClimbRail(hitRail, ts, true);
          } else if (x <= 4 || x >= maxX - 4 || ts >= stateUntil) {
            vx = dir * 40;
            vy = 0;
            state = "fall";
            setAnim("fall");
          }
        }
      } else if (state === "sit-green") {
        if (greenZone) {
          x = greenZone.x;
          y = greenZone.y;
        }
        if (ts >= stateUntil) {
          const sbRail = rails.find((rl) => rl.id === "sidebar-right");
          if (sbRail && Math.random() < 0.65) {
            // Climb back up Sidebar past all red-boxed menu items!
            startClimbRail(sbRail, ts, false);
          } else {
            // Jump out to the main content area!
            dir = 1;
            vx = 135;
            vy = 210;
            state = "fall";
            setAnim("jump");
          }
        }
      } else if (state === "fall") {
        x += vx * dt;
        vy -= 860 * dt;
        y += vy * dt;
        if (vy < 0 && currentAnim !== "fall") setAnim("fall");

        // Land gently in green zone if falling directly onto it!
        if (greenZone && vy < 0 && Math.abs(x - greenZone.x) < 48 && y <= greenZone.y + 12 && y >= greenZone.y - 24) {
          enterGreenZoneSit(ts);
        } else if (y <= 0) {
          y = 0;
          vx = 0;
          vy = 0;
          state = "bounce";
          setAnim("bounce");
          stateUntil = ts + 520;
        }
      } else if (state === "bounce") {
        if (ts >= stateUntil) {
          state = "idle";
          setAnim("sit");
          stateUntil = ts + 1800;
        }
      } else if (state === "idle") {
        if (ts >= stateUntil) pickNextState(ts);
      } else if (state === "drag") {
        let f = 1;
        if (dragVx < -14) f = 10;
        else if (dragVx < -5) f = 8;
        else if (dragVx < -1) f = 6;
        else if (dragVx > 14) f = 9;
        else if (dragVx > 5) f = 7;
        else if (dragVx > 1) f = 5;
        else f = Math.floor(ts / 180) % 2 === 0 ? 5 : 6;
        setImgSrc(`shimeji/${skin}/shime${f}.png`);
        dragVx *= 0.82;
      }

      if (state !== "drag") {
        const anim = ANIMS[currentAnim] || ANIMS.stand;
        animElapsed += dt;
        const idx = Math.floor(animElapsed * anim.fps) % anim.frames.length;
        setImgSrc(`shimeji/${skin}/shime${anim.frames[idx]}.png`);
      }

      renderPosition();
      updateProximityGlow();
    }

    rafId = requestAnimationFrame(loop);
  }

  function applySkin(newSkin, notify = false) {
    if (!SKINS.includes(newSkin)) return;
    skin = newSkin;
    localStorage.setItem("hsk_shimeji_skin", skin);
    preloadSkin(skin);
    lastSrc = "";
    const sel = document.getElementById("hsk-shimeji-skin-select");
    if (sel) sel.value = skin;
    if (mounted) {
      setImgSrc(`shimeji/${skin}/shime11.png`);
    }
    if (notify && window.hskShowToast) {
      window.hskShowToast(`Đã đổi thú cưng sang: ${SKIN_LABELS[skin]}`);
    }
  }

  window.hskSetShimejiSkin = function (newSkin) {
    applySkin(newSkin, true);
  };

  function mount() {
    if (mounted || !isDesktop() || !isShimejiActive()) return;
    mounted = true;
    preloadSkin(skin);
    measureLayout();

    const initSrc = `shimeji/${skin}/shime11.png`;
    stageEl = document.createElement("div");
    stageEl.id = "hsk-shimeji-stage";
    stageEl.className = "shimeji-stage no-print";
    stageEl.innerHTML = `
      <div class="shimeji-actor" id="hsk-shimeji-actor" title="Kéo thả hoặc bấm vào Shimeji">
        <div class="shimeji-hover-tools">
          <button type="button" class="shimeji-mini-btn" id="hsk-shimeji-skin" title="Đổi Shimeji Trắng / Kuro Đen">◐</button>
          <button type="button" class="shimeji-mini-btn" id="hsk-shimeji-hide" title="Cất thú cưng">&times;</button>
        </div>
        <div class="shimeji-bubble zh" id="hsk-shimeji-bubble"></div>
        <img class="shimeji-img" id="hsk-shimeji-img" src="${initSrc}" alt="Shimeji" draggable="false" />
      </div>
    `;
    document.body.appendChild(stageEl);

    actorEl = stageEl.querySelector("#hsk-shimeji-actor");
    imgEl = stageEl.querySelector("#hsk-shimeji-img");
    bubbleEl = stageEl.querySelector("#hsk-shimeji-bubble");
    lastSrc = initSrc;

    stageEl.querySelector("#hsk-shimeji-hide").addEventListener("click", (e) => {
      e.stopPropagation();
      window.hskSetShimejiEnabled(false);
      if (window.hskShowToast) window.hskShowToast("Đã cất thú cưng Shimeji (bật lại trong ⚙️ Sidebar).");
    });

    stageEl.querySelector("#hsk-shimeji-skin").addEventListener("click", (e) => {
      e.stopPropagation();
      applySkin(skin === "white" ? "kuro" : "white", true);
    });

    actorEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".shimeji-hover-tools")) return;
      e.preventDefault();
      isPointerDown = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastMouseX = e.clientX;
      draggedDist = 0;
      dragVx = 0;

      const rect = actorEl.getBoundingClientRect();
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      actorEl.setPointerCapture(e.pointerId);
    });

    actorEl.addEventListener("pointermove", (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      draggedDist = Math.hypot(dx, dy);
      dragVx = e.clientX - lastMouseX;
      lastMouseX = e.clientX;

      if (draggedDist > 6) {
        activeRail = null;
        state = "drag";
        x = e.clientX - dragOffsetX;
        y = window.innerHeight - (e.clientY - dragOffsetY + PET_SIZE);
        renderPosition();
        updateProximityGlow();
      }
    });

    const endPointer = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      const now = performance.now();
      if (draggedDist > 6) {
        // Check if dropped right inside/near the green sitting zone!
        if (greenZone && Math.hypot(x - greenZone.x, y - greenZone.y) < 75) {
          enterGreenZoneSit(now);
        } else {
          // Check if dropped right onto a red vertical rail -> cling to it!
          const nearRail = rails.find((rl) => Math.abs(x - rl.x) < 28 && y > rl.minY + 20);
          if (nearRail) {
            startClimbRail(nearRail, now, false);
          } else {
            vx = Math.max(-260, Math.min(260, dragVx * 14));
            vy = 60;
            state = "fall";
            setAnim("fall");
          }
        }
      } else {
        if (state !== "sit-green") {
          state = "idle";
          vx = 0;
          setAnim("sitLookUp");
          stateUntil = now + 3200;
        }
        const msg = quotes[Math.floor(Math.random() * quotes.length)];
        showBubble("✨ " + msg, 4200);
      }
    };

    actorEl.addEventListener("pointerup", endPointer);
    actorEl.addEventListener("pointercancel", endPointer);

    // Start sitting nicely in the green zone if available, else bottom right!
    if (greenZone) {
      enterGreenZoneSit(performance.now());
    } else {
      x = Math.max(260, window.innerWidth - 170);
      y = 0;
      state = "idle";
      setAnim("sit");
      stateUntil = performance.now() + 2400;
    }
    renderPosition();
    updateProximityGlow();
    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function unmount() {
    mounted = false;
    clearAllGlow();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stageEl) {
      stageEl.remove();
      stageEl = null;
      actorEl = null;
      imgEl = null;
      bubbleEl = null;
    }
  }

  window.hskSetShimejiEnabled = function (on) {
    userShimejiEnabled = Boolean(on);
    localStorage.setItem("hsk_shimeji_enabled", userShimejiEnabled ? "on" : "off");
    const chk = document.getElementById("hsk-shimeji-toggle");
    if (chk) chk.checked = userShimejiEnabled;
    if (isShimejiActive() && isDesktop()) {
      mount();
    } else {
      unmount();
    }
  };

  window.addEventListener("resize", () => {
    if (isDesktop() && isShimejiActive()) {
      if (!mounted) mount();
      else {
        measureLayout();
        renderPosition();
      }
    } else if (mounted) {
      unmount();
    }
  });

  Promise.all([loadQuotes(), loadShimejiSettings()]).then(() => {
    if (isDesktop() && isShimejiActive()) {
      setTimeout(mount, 700);
    }
  });
})();
