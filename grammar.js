(() => {
  const sb = window.sb;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  const LEVELS = ["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7-9"];
  const PAGE_SIZE = 30;

  let allGrammar = [];
  let filtered = [];
  let visibleCount = PAGE_SIZE;

  async function loadGrammar() {
    const { data, error } = await sb
      .from("hsk3_grammar")
      .select("id, code, level, category, title, formula, usage_vi, example_zh, example_pinyin, example_vi, common_mistake")
      .order("level", { ascending: true })
      .order("code", { ascending: true })
      .limit(1000);

    if (error) {
      showToast("Lỗi tải dữ liệu ngữ pháp: " + error.message);
      return;
    }

    allGrammar = data || [];
    document.getElementById("grammar-total-pill").textContent = `${allGrammar.length} điểm ngữ pháp`;

    renderSyllabusTable();
    applyFilter();
  }

  function renderSyllabusTable() {
    const counts = {};
    allGrammar.forEach((g) => {
      counts[g.level] = (counts[g.level] || 0) + 1;
    });

    let cumulative = 0;
    const tbody = document.getElementById("grammar-syllabus-tbody");
    tbody.innerHTML = LEVELS.map((lvl) => {
      const c = counts[lvl] || 0;
      cumulative += c;
      const label = lvl === "HSK 7-9" ? "HSK 7–9" : lvl;
      return `
        <tr>
          <td><strong>${label}</strong></td>
          <td><span class="badge ${c > 0 ? "badge-green" : "badge-gray"}">${c} điểm</span></td>
          <td>${cumulative}</td>
          <td><button class="btn btn-secondary btn-sm" data-pick-lvl="${lvl}">Xem ${label}</button></td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll("[data-pick-lvl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("grammar-level").value = btn.dataset.pickLvl;
        applyFilter();
        document.getElementById("grammar-level").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function updatePracticeLink(lvl) {
    const btn = document.getElementById("btn-practice-grammar-level");
    const m = /^HSK ([1-6])$/.exec(lvl);
    if (m) {
      btn.href = `index.html?practice_level=${m[1]}&practice_skill=grammar`;
      btn.textContent = `Luyện bài tập Ngữ pháp HSK ${m[1]} →`;
    } else {
      btn.href = `index.html?practice_level=all&practice_skill=grammar`;
      btn.textContent = `Luyện bài tập Ngữ pháp tổng hợp →`;
    }
  }

  function applyFilter() {
    const lvl = document.getElementById("grammar-level").value;
    const cat = document.getElementById("grammar-category").value;
    const q = document.getElementById("grammar-search").value.trim().toLowerCase();

    updatePracticeLink(lvl);

    filtered = allGrammar.filter((g) => {
      if (lvl !== "all" && g.level !== lvl) return false;
      if (cat !== "all" && g.category !== cat) return false;
      if (q) {
        const hay = `${g.title} ${g.formula} ${g.usage_vi} ${g.example_zh} ${g.example_pinyin} ${g.example_vi} ${g.common_mistake || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    visibleCount = PAGE_SIZE;
    document.getElementById("grammar-filter-summary").textContent = `(${filtered.length} điểm phù hợp)`;
    renderList();
  }

  function renderList() {
    const container = document.getElementById("grammar-list");
    const moreWrap = document.getElementById("grammar-load-more-wrap");

    if (filtered.length === 0) {
      container.innerHTML = `<p class="muted">Không tìm thấy điểm ngữ pháp nào khớp bộ lọc.</p>`;
      moreWrap.classList.add("hidden");
      return;
    }

    const slice = filtered.slice(0, visibleCount);
    container.innerHTML = slice
      .map(
        (g, idx) => `
        <article class="q-card">
          <div class="q-header">
            <div class="q-tags">
              <span class="q-num">#${idx + 1}</span>
              <span class="badge badge-red">${escapeHTML(g.level === "HSK 7-9" ? "HSK 7–9" : g.level)}</span>
              <span class="badge badge-gray">${escapeHTML(g.category)}</span>
            </div>
            <button class="btn-speak" type="button" data-speak="${escapeHTML(g.example_zh)}">🔊 Nghe ví dụ</button>
          </div>

          <h2 class="zh" style="font-size:18px; margin-bottom:8px;">${escapeHTML(g.title)}</h2>

          <div style="background:var(--primary-soft); color:var(--primary); padding:8px 12px; border-radius:9px; font-weight:600; font-size:14px; margin-bottom:10px;" class="zh">
            Cấu trúc: ${escapeHTML(g.formula)}
          </div>

          <p style="margin:0 0 10px; font-size:14px;"><strong>Cách dùng:</strong> ${escapeHTML(g.usage_vi)}</p>

          <div class="q-explain" style="margin-top:0;">
            <div class="zh" style="font-size:16px; font-weight:500;">${escapeHTML(g.example_zh)}</div>
            <div class="muted">${escapeHTML(g.example_pinyin)}</div>
            <div style="margin-top:2px;">${escapeHTML(g.example_vi)}</div>
          </div>

          ${
            g.common_mistake
              ? `<div style="margin-top:10px; padding:9px 12px; border-radius:9px; background:var(--amber-soft); color:#7a4505; font-size:13px;">
                   <strong>Lưu ý / Lỗi thường gặp:</strong> ${escapeHTML(g.common_mistake)}
                 </div>`
              : ""
          }
        </article>
      `
      )
      .join("");

    container.querySelectorAll(".btn-speak").forEach((btn) => {
      btn.addEventListener("click", () => window.hskSpeakChinese(btn.dataset.speak));
    });

    if (visibleCount < filtered.length) {
      moreWrap.classList.remove("hidden");
      document.getElementById("btn-grammar-load-more").textContent =
        `Xem thêm (${filtered.length - visibleCount} điểm còn lại)`;
    } else {
      moreWrap.classList.add("hidden");
    }
  }

  document.getElementById("btn-grammar-load-more").addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    renderList();
  });

  document.getElementById("grammar-level").addEventListener("change", applyFilter);
  document.getElementById("grammar-category").addEventListener("change", applyFilter);
  document.getElementById("grammar-search").addEventListener("input", applyFilter);

  if (window.hskInitDrawer) window.hskInitDrawer();
  if (window.hskTrackVisit) window.hskTrackVisit("Ngữ pháp HSK 3.0");
  loadGrammar();
})();
