(() => {
  const sb = window.sb;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  const SYLLABUS_2025 = [
    { level: "HSK 1", newWords: "300", cumulative: "300" },
    { level: "HSK 2", newWords: "200", cumulative: "500" },
    { level: "HSK 3", newWords: "500", cumulative: "1.000" },
    { level: "HSK 4", newWords: "1.000", cumulative: "2.000" },
    { level: "HSK 5", newWords: "1.600", cumulative: "3.600" },
    { level: "HSK 6", newWords: "1.800", cumulative: "5.400" },
    { level: "HSK 7-9", newWords: "5.600", cumulative: "11.000" }
  ];

  const PAGE_SIZE = 30;
  let loadedItems = [];
  let totalMatched = 0;
  let currentOffset = 0;
  let mode = "list"; // 'list' | 'flashcard'
  let fcIndex = 0;
  let fcFlipped = false;
  let searchTimer = null;

  async function loadCounts() {
    const { data, error } = await sb.rpc("get_hsk3_vocab_counts");
    if (error) {
      showToast("Lỗi tải thống kê từ vựng: " + error.message);
      return;
    }
    const counts = data || {};
    const totalAll = Object.values(counts).reduce((s, n) => s + Number(n || 0), 0);
    document.getElementById("vocab-total-pill").textContent = `${totalAll.toLocaleString("vi-VN")} từ hiện có / 11.000 mục tiêu`;
    renderSyllabusTable(counts);
  }

  function renderSyllabusTable(counts) {
    const tbody = document.getElementById("syllabus-tbody");
    tbody.innerHTML = SYLLABUS_2025.map((row) => {
      const c = counts[row.level] || 0;
      const displayLevel = row.level === "HSK 7-9" ? "HSK 7–9" : row.level;
      return `
        <tr>
          <td><strong>${displayLevel}</strong></td>
          <td>${row.newWords}</td>
          <td>${row.cumulative}</td>
          <td><span class="badge ${c > 0 ? "badge-green" : "badge-gray"}">${c} từ</span></td>
          <td><button class="btn btn-secondary btn-sm" data-pick-level="${row.level}">Học ${displayLevel}</button></td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll("[data-pick-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("vocab-level").value = btn.dataset.pickLevel;
        runServerSearch(true);
        document.getElementById("vocab-level").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  async function runServerSearch(reset = true) {
    if (reset) {
      currentOffset = 0;
      loadedItems = [];
    }

    const q = document.getElementById("vocab-search").value.trim();
    const lvl = document.getElementById("vocab-level").value;
    const pos = document.getElementById("vocab-pos").value;

    document.getElementById("vocab-filter-summary").textContent = "Đang tìm kiếm...";

    const { data, error } = await sb.rpc("search_hsk3_vocabulary", {
      p_query: q,
      p_level: lvl,
      p_pos: pos,
      p_limit: PAGE_SIZE,
      p_offset: currentOffset
    });

    if (error) {
      showToast("Lỗi tìm kiếm từ vựng: " + error.message);
      document.getElementById("vocab-filter-summary").textContent = "";
      return;
    }

    totalMatched = data?.total || 0;
    const newItems = data?.items || [];
    loadedItems = reset ? newItems : [...loadedItems, ...newItems];
    currentOffset = loadedItems.length;

    if (reset) {
      fcIndex = 0;
      fcFlipped = false;
    }

    document.getElementById("vocab-filter-summary").textContent =
      `Tìm thấy ${totalMatched.toLocaleString("vi-VN")} từ (đang hiển thị ${loadedItems.length})`;

    renderCurrentMode();
  }

  function renderCurrentMode() {
    const listPanel = document.getElementById("vocab-list-panel");
    const fcPanel = document.getElementById("vocab-flashcard-panel");
    const moreWrap = document.getElementById("vocab-load-more-wrap");

    if (mode === "list") {
      listPanel.classList.remove("hidden");
      fcPanel.classList.add("hidden");
      renderList();
      if (loadedItems.length < totalMatched) {
        moreWrap.classList.remove("hidden");
        document.getElementById("btn-vocab-load-more").textContent =
          `Xem thêm (${totalMatched - loadedItems.length} từ còn lại)`;
      } else {
        moreWrap.classList.add("hidden");
      }
    } else {
      listPanel.classList.add("hidden");
      moreWrap.classList.add("hidden");
      fcPanel.classList.remove("hidden");
      renderFlashcard();
    }
  }

  function buildCharLinks(hanzi) {
    const chars = [...new Set((hanzi.match(/[\u4e00-\u9fff]/g) || []))];
    return chars
      .map(
        (ch) =>
          `<a class="btn-speak zh" href="hanzi.html?char=${encodeURIComponent(ch)}" style="text-decoration:none;" title="Xem thứ tự nét & tập viết chữ ${ch}">✍️ ${ch}</a>`
      )
      .join("");
  }

  function renderList() {
    const container = document.getElementById("vocab-list-panel");
    if (loadedItems.length === 0) {
      container.innerHTML = `<p class="muted">Không tìm thấy từ vựng phù hợp. Bạn có thể thử gõ Pinyin không dấu (ví dụ: <code>titie</code>) hoặc tiếng Việt không dấu (ví dụ: <code>chu dao</code>).</p>`;
      return;
    }

    container.innerHTML = loadedItems
      .map(
        (v) => `
        <article class="q-card">
          <div class="q-header">
            <div class="q-tags">
              <span class="badge badge-red">${escapeHTML(v.level === "HSK 7-9" ? "HSK 7–9" : v.level)}</span>
              ${v.pos ? `<span class="badge badge-gray zh">${escapeHTML(v.pos)}</span>` : ""}
            </div>
            <div class="actions-row">
              ${buildCharLinks(v.hanzi)}
              <button class="btn-speak" type="button" data-speak="${escapeHTML(v.hanzi)}">🔊 Đọc từ</button>
              ${v.example_zh ? `<button class="btn-speak" type="button" data-speak="${escapeHTML(v.example_zh)}">🔊 Đọc ví dụ</button>` : ""}
            </div>
          </div>
          <div style="display:flex; align-items:baseline; gap:12px; flex-wrap:wrap; margin-bottom:6px;">
            <span class="zh" style="font-size:26px; font-weight:700;">${escapeHTML(v.hanzi)}</span>
            <span style="font-size:16px; color:var(--primary); font-weight:500;">${escapeHTML(v.pinyin)}</span>
            <span style="font-size:16px; font-weight:600;">— ${escapeHTML(v.meaning_vi)}</span>
          </div>
          ${
            v.example_zh
              ? `<div class="q-explain" style="margin-top:8px;">
                   <div class="zh" style="font-size:16px; font-weight:500;">${escapeHTML(v.example_zh)}</div>
                   ${v.example_pinyin ? `<div class="muted">${escapeHTML(v.example_pinyin)}</div>` : ""}
                   ${v.example_vi ? `<div style="margin-top:2px;">${escapeHTML(v.example_vi)}</div>` : ""}
                 </div>`
              : ""
          }
        </article>
      `
      )
      .join("");

    container.querySelectorAll(".btn-speak[data-speak]").forEach((btn) => {
      btn.addEventListener("click", () => window.hskSpeakChinese(btn.dataset.speak));
    });
  }

  function renderFlashcard() {
    if (loadedItems.length === 0) {
      document.getElementById("fc-hanzi").textContent = "Trống";
      document.getElementById("fc-pinyin").textContent = "Không có từ phù hợp";
      document.getElementById("fc-back").classList.add("hidden");
      return;
    }

    const v = loadedItems[fcIndex];
    document.getElementById("fc-level").textContent = v.level === "HSK 7-9" ? "HSK 7–9" : v.level;
    document.getElementById("fc-pos").textContent = v.pos || "Từ vựng";
    document.getElementById("fc-index").textContent = `${fcIndex + 1} / ${loadedItems.length}`;
    document.getElementById("fc-hanzi").textContent = v.hanzi;
    document.getElementById("fc-pinyin").textContent = v.pinyin;
    document.getElementById("fc-meaning").textContent = v.meaning_vi;
    document.getElementById("fc-ex-zh").textContent = v.example_zh || "";
    document.getElementById("fc-ex-pinyin").textContent = v.example_pinyin || "";
    document.getElementById("fc-ex-vi").textContent = v.example_vi || "";

    document.getElementById("fc-back").classList.toggle("hidden", !fcFlipped);
    document.getElementById("fc-hint").classList.toggle("hidden", fcFlipped);
  }

  document.getElementById("btn-mode-list").addEventListener("click", () => {
    mode = "list";
    document.getElementById("btn-mode-list").className = "btn btn-primary btn-sm";
    document.getElementById("btn-mode-flashcard").className = "btn btn-secondary btn-sm";
    renderCurrentMode();
  });

  document.getElementById("btn-mode-flashcard").addEventListener("click", () => {
    mode = "flashcard";
    document.getElementById("btn-mode-list").className = "btn btn-secondary btn-sm";
    document.getElementById("btn-mode-flashcard").className = "btn btn-primary btn-sm";
    renderCurrentMode();
  });

  const flipCard = () => {
    fcFlipped = !fcFlipped;
    renderFlashcard();
  };
  document.getElementById("flashcard-box").addEventListener("click", flipCard);
  document.getElementById("btn-fc-flip").addEventListener("click", flipCard);

  document.getElementById("btn-fc-prev").addEventListener("click", () => {
    if (loadedItems.length === 0) return;
    fcIndex = (fcIndex - 1 + loadedItems.length) % loadedItems.length;
    fcFlipped = false;
    renderFlashcard();
  });

  document.getElementById("btn-fc-next").addEventListener("click", () => {
    if (loadedItems.length === 0) return;
    fcIndex = (fcIndex + 1) % loadedItems.length;
    fcFlipped = false;
    renderFlashcard();
  });

  document.getElementById("btn-fc-speak").addEventListener("click", () => {
    if (loadedItems.length === 0) return;
    const v = loadedItems[fcIndex];
    window.hskSpeakChinese(fcFlipped && v.example_zh ? v.example_zh : v.hanzi);
  });

  document.getElementById("btn-vocab-load-more").addEventListener("click", () => runServerSearch(false));
  document.getElementById("vocab-level").addEventListener("change", () => runServerSearch(true));
  document.getElementById("vocab-pos").addEventListener("change", () => runServerSearch(true));
  document.getElementById("vocab-search").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runServerSearch(true), 280);
  });

  loadCounts();
  runServerSearch(true);
})();
