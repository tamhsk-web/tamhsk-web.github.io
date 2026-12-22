(() => {
  const sb = window.sb;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  let allHanzi = [];
  let filtered = [];
  let activeItem = null;
  let writer = null;
  let showOutline = true;

  async function loadHanzi() {
    const { data, error } = await sb
      .from("hsk3_hanzi")
      .select("id, char, pinyin, han_viet, meaning_vi, radical, stroke_count, structure, words, level")
      .order("level", { ascending: true })
      .order("stroke_count", { ascending: true })
      .limit(1000);

    if (error) {
      showToast("Lỗi tải dữ liệu Chữ Hán: " + error.message);
      return;
    }

    allHanzi = data || [];
    document.getElementById("hanzi-total-count").textContent = allHanzi.length;

    // Populate unique radicals
    const radicals = [...new Set(allHanzi.map((h) => h.radical).filter(Boolean))].sort();
    const radSel = document.getElementById("hanzi-radical");
    radSel.innerHTML =
      `<option value="all">Mọi bộ thủ (${radicals.length})</option>` +
      radicals.map((r) => `<option value="${escapeHTML(r)}">${escapeHTML(r)}</option>`).join("");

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
            structure: "Giáo viên có thể bổ sung phân tích chữ này trong mục Chữ Hán ở trang Giáo viên.",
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
    const rad = document.getElementById("hanzi-radical").value;
    const q = document.getElementById("hanzi-search").value.trim().toLowerCase();

    filtered = allHanzi.filter((h) => {
      if (lvl !== "all" && h.level !== lvl) return false;
      if (rad !== "all" && h.radical !== rad) return false;
      if (q) {
        const hay = `${h.char} ${h.pinyin} ${h.han_viet} ${h.meaning_vi} ${h.radical} ${h.structure} ${h.words || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("hanzi-filter-summary").textContent = `Hiển thị ${filtered.length} chữ`;
    renderGrid();
  }

  function renderGrid() {
    const grid = document.getElementById("hanzi-grid");
    if (filtered.length === 0) {
      grid.innerHTML = `<p class="muted" style="grid-column:1/-1;">Không có chữ Hán nào khớp bộ lọc.</p>`;
      return;
    }

    grid.innerHTML = filtered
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
          structure: "Giáo viên có thể bổ sung phân tích chữ này trong mục Chữ Hán ở trang Giáo viên.",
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
