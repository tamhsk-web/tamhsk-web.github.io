(() => {
  const sb = window.sb;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  const PAGE_SIZE = 60;
  let allHanzi = [];
  let filtered = [];
  let visibleCount = PAGE_SIZE;
  let activeItem = null;
  let writer = null;
  let showOutline = true;

  function stripAccents(str = "") {
    return String(str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  function getRadicalKey(rad = "") {
    const s = String(rad || "").trim();
    if (!s) return "";
    // First non-ASCII CJK/radical character, fallback to first char
    const m = s.match(/[\u2E80-\u2EFF\u2F00-\u2FDF\u3400-\u9FFF]/);
    return m ? m[0] : s[0];
  }

  async function loadHanzi() {
    document.getElementById("hanzi-filter-summary").textContent = "Đang tải kho Chữ Hán...";
    const collected = [];
    const CHUNK = 1000;
    for (let offset = 0; offset < 5000; offset += CHUNK) {
      const { data, error } = await sb
        .from("hsk3_hanzi")
        .select("id, char, pinyin, han_viet, meaning_vi, radical, stroke_count, structure, words, level")
        .order("level", { ascending: true })
        .order("stroke_count", { ascending: true })
        .order("char", { ascending: true })
        .range(offset, offset + CHUNK - 1);

      if (error) {
        showToast("Lỗi tải dữ liệu Chữ Hán: " + error.message);
        break;
      }
      if (!data || data.length === 0) break;
      collected.push(...data);
      if (data.length < CHUNK) break;
    }

    allHanzi = collected.map((h) => ({
      ...h,
      _radKey: getRadicalKey(h.radical),
      _searchPlain: stripAccents(`${h.char} ${h.pinyin} ${h.han_viet} ${h.meaning_vi} ${h.radical} ${h.structure} ${h.words || ""}`)
    }));
    document.getElementById("hanzi-total-count").textContent = allHanzi.length.toLocaleString("vi-VN");

    // Gom nhóm bộ thủ theo ký tự gốc (tránh tách lẻ các biến thể tên tiếng Việt)
    const radGroups = new Map();
    for (const h of allHanzi) {
      if (!h._radKey) continue;
      if (!radGroups.has(h._radKey)) {
        radGroups.set(h._radKey, { key: h._radKey, labelCounts: new Map(), total: 0 });
      }
      const g = radGroups.get(h._radKey);
      g.total += 1;
      const lbl = (h.radical || h._radKey).trim();
      g.labelCounts.set(lbl, (g.labelCounts.get(lbl) || 0) + 1);
    }

    const sortedRads = [...radGroups.values()]
      .map((g) => {
        // Pick most frequent label for this radical key
        let bestLabel = g.key;
        let bestCnt = -1;
        for (const [lbl, cnt] of g.labelCounts.entries()) {
          if (cnt > bestCnt) {
            bestCnt = cnt;
            bestLabel = lbl;
          }
        }
        return { key: g.key, label: bestLabel, total: g.total };
      })
      .sort((a, b) => b.total - a.total);

    const radSel = document.getElementById("hanzi-radical");
    radSel.innerHTML =
      `<option value="all">Mọi bộ thủ (${sortedRads.length} bộ)</option>` +
      sortedRads
        .map((r) => `<option value="${escapeHTML(r.key)}">${escapeHTML(r.label)} (${r.total})</option>`)
        .join("");

    applyFilter();
    const urlChar = new URLSearchParams(window.location.search).get("char");
    const charMatch = urlChar ? urlChar.match(/[\u4e00-\u9fff]/) : null;
    if (charMatch) {
      const ch = charMatch[0];
      const found = allHanzi.find((h) => h.char === ch);
      if (found) {
        selectHanzi(found, false);
      } else {
        selectHanzi(
          {
            char: ch,
            pinyin: "Tra nhanh",
            han_viet: "",
            meaning_vi: "Chữ này chưa có trong kho mô tả, nhưng bạn vẫn có thể xem thứ tự nét & tập viết trực tiếp!",
            radical: "—",
            stroke_count: "?",
            structure: "Bạn có thể liên hệ giáo viên để bổ sung phân tích.",
            words: "",
            level: "HSK 1"
          },
          false
        );
      }
    } else if (allHanzi.length > 0) {
      selectHanzi(allHanzi[0], false);
    }
  }

  function applyFilter() {
    const lvl = document.getElementById("hanzi-level").value;
    const radKey = document.getElementById("hanzi-radical").value;
    const q = stripAccents(document.getElementById("hanzi-search").value.trim());

    filtered = allHanzi.filter((h) => {
      if (lvl !== "all" && h.level !== lvl) return false;
      if (radKey !== "all" && h._radKey !== radKey) return false;
      if (q && !h._searchPlain.includes(q)) return false;
      return true;
    });

    visibleCount = PAGE_SIZE;
    renderGrid();
  }

  function renderGrid() {
    const grid = document.getElementById("hanzi-grid");
    const moreWrap = document.getElementById("hanzi-load-more-wrap");
    const moreBtn = document.getElementById("btn-hanzi-load-more");

    if (filtered.length === 0) {
      document.getElementById("hanzi-filter-summary").textContent = "Không tìm thấy chữ nào";
      grid.innerHTML = `<p class="muted" style="grid-column:1/-1;">Không có chữ Hán nào khớp bộ lọc.</p>`;
      if (moreWrap) moreWrap.classList.add("hidden");
      return;
    }

    const slice = filtered.slice(0, visibleCount);
    document.getElementById("hanzi-filter-summary").textContent =
      `Hiển thị ${slice.length.toLocaleString("vi-VN")} / ${filtered.length.toLocaleString("vi-VN")} chữ`;

    grid.innerHTML = slice
      .map((h) => {
        const isActive = activeItem && activeItem.char === h.char;
        return `
          <button type="button" class="option-btn ${isActive ? "selected" : ""}" data-char="${escapeHTML(h.char)}" style="flex-direction:column; align-items:center; gap:3px; padding:12px 8px; text-align:center;">
            <span class="zh" style="font-size:28px; font-weight:700; line-height:1.15;">${escapeHTML(h.char)}</span>
            <span style="font-size:12px; color:var(--primary); font-weight:600;">${escapeHTML(h.pinyin)}</span>
            <span style="font-size:11px; color:var(--muted);">${escapeHTML(h.han_viet || h.meaning_vi)} • ${h.stroke_count} nét</span>
          </button>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = allHanzi.find((x) => x.char === btn.dataset.char);
        if (found) selectHanzi(found, true);
      });
    });

    if (moreWrap && moreBtn) {
      const remaining = filtered.length - slice.length;
      if (remaining > 0) {
        moreWrap.classList.remove("hidden");
        moreBtn.textContent = `Xem thêm ${Math.min(PAGE_SIZE, remaining)} chữ (còn ${remaining.toLocaleString("vi-VN")} chữ)`;
      } else {
        moreWrap.classList.add("hidden");
      }
    }
  }

  const btnLoadMore = document.getElementById("btn-hanzi-load-more");
  if (btnLoadMore) {
    btnLoadMore.addEventListener("click", () => {
      visibleCount += PAGE_SIZE;
      renderGrid();
    });
  }

  function mountWriter(char) {
    const target = document.getElementById("hanzi-writer-target");
    target.innerHTML = "";
    document.getElementById("quiz-status-hint").textContent = "";
    showOutline = true;
    document.getElementById("btn-toggle-outline").textContent = "Ẩn nét mờ";

    if (typeof window.HanziWriter === "undefined") {
      target.innerHTML = `<div style="padding:80px 10px; font-size:13px; color:var(--muted);">Không tải được thư viện Hanzi Writer.</div>`;
      return;
    }

    writer = window.HanziWriter.create("hanzi-writer-target", char, {
      width: 220,
      height: 220,
      padding: 14,
      showOutline: true,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 220,
      strokeColor: "#1f1d1a",
      radicalColor: "#c0392b",
      outlineColor: "#ddd4c7",
      drawingColor: "#c0392b",
      drawingWidth: 16
    });
  }

  function selectHanzi(item, scrollToTop) {
    activeItem = item;
    document.getElementById("hz-level").textContent = item.level === "HSK 7-9" ? "HSK 7–9" : item.level;
    document.getElementById("hz-radical").textContent = `Bộ thủ: ${item.radical || "—"}`;
    document.getElementById("hz-strokes").textContent = `${item.stroke_count || "?"} nét`;
    document.getElementById("hz-char").textContent = item.char;
    document.getElementById("hz-pinyin").textContent = item.pinyin || "—";
    document.getElementById("hz-hanviet").textContent = item.han_viet ? `Hán Việt: ${item.han_viet}` : "Chữ Hán";
    document.getElementById("hz-meaning").textContent = item.meaning_vi || "Chưa có dữ liệu mô tả (bạn vẫn có thể xem thứ tự nét & tập viết).";
    document.getElementById("hz-structure").textContent = item.structure || "Chưa có phân tích cấu tạo chữ.";
    document.getElementById("hz-words").textContent = item.words || "—";

    mountWriter(item.char);
    renderGrid();
    if (scrollToTop) {
      document.getElementById("hanzi-studio").scrollIntoView({ behavior: "smooth" });
    }
  }

  // Controls
  document.getElementById("btn-animate-strokes").addEventListener("click", () => {
    if (!writer) return;
    document.getElementById("quiz-status-hint").textContent = "Đang chạy hoạt ảnh thứ tự nét...";
    writer.animateCharacter({
      onComplete: () => {
        document.getElementById("quiz-status-hint").textContent = "Hoàn thành! Bấm 'Tập viết chấm nét' để thực hành.";
      }
    });
  });

  document.getElementById("btn-quiz-strokes").addEventListener("click", () => {
    if (!writer) return;
    document.getElementById("quiz-status-hint").textContent = "Hãy dùng chuột hoặc ngón tay viết theo đúng thứ tự từng nét!";
    writer.quiz({
      onMistake: () => {
        document.getElementById("quiz-status-hint").textContent = "Chưa đúng nét — hãy thử lại theo gợi ý nhé!";
      },
      onCorrectStroke: (data) => {
        document.getElementById("quiz-status-hint").textContent =
          `Đúng nét ${data.strokeNum + 1}! Còn ${data.strokesRemaining} nét nữa.`;
      },
      onComplete: (summary) => {
        document.getElementById("quiz-status-hint").textContent =
          `Xuất sắc! Bạn đã viết xong chữ "${summary.character}" (sai ${summary.totalMistakes} lần).`;
        showToast(`Hoàn thành tập viết chữ ${summary.character}!`);
      }
    });
  });

  document.getElementById("btn-toggle-outline").addEventListener("click", () => {
    if (!writer) return;
    showOutline = !showOutline;
    if (showOutline) {
      writer.showOutline();
      document.getElementById("btn-toggle-outline").textContent = "Ẩn nét mờ";
    } else {
      writer.hideOutline();
      document.getElementById("btn-toggle-outline").textContent = "Hiện nét mờ";
    }
  });

  document.getElementById("btn-speak-char").addEventListener("click", () => {
    if (activeItem) window.hskSpeakChinese(activeItem.char);
  });

  document.getElementById("btn-speak-words").addEventListener("click", () => {
    if (!activeItem || !activeItem.words) return;
    const onlyZh = (activeItem.words.match(/[\u4e00-\u9fff]+/g) || []).join("，");
    if (onlyZh) window.hskSpeakChinese(onlyZh);
  });

  document.getElementById("btn-quick-char").addEventListener("click", () => {
    const val = document.getElementById("quick-char-input").value.trim();
    const match = val.match(/[\u4e00-\u9fff]/);
    if (!match) {
      showToast("Vui lòng nhập 1 chữ Hán hợp lệ (ví dụ: 爱, 学, 体).");
      return;
    }
    const ch = match[0];
    const found = allHanzi.find((h) => h.char === ch);
    if (found) {
      selectHanzi(found, false);
    } else {
      selectHanzi(
        {
          char: ch,
          pinyin: "Tra nhanh",
          han_viet: "",
          meaning_vi: "Chữ này chưa có trong kho mô tả, nhưng bạn vẫn có thể xem thứ tự nét & tập viết trực tiếp!",
          radical: "—",
          stroke_count: "?",
          structure: "Bạn có thể liên hệ giáo viên để bổ sung phân tích.",
          words: "",
          level: "HSK 1"
        },
        false
      );
    }
  });

  document.getElementById("hanzi-level").addEventListener("change", applyFilter);
  document.getElementById("hanzi-radical").addEventListener("change", applyFilter);
  document.getElementById("hanzi-search").addEventListener("input", applyFilter);

  if (window.hskInitDrawer) window.hskInitDrawer();
  if (window.hskTrackVisit) window.hskTrackVisit("Chữ Hán");
  loadHanzi();
})();
