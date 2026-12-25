(() => {
  const sb = window.sb;
  const SKILL_LABELS = window.HSK_SKILL_LABELS;
  const LETTERS = window.HSK_LETTERS;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  let currentUser = null;
  let allQuestions = [];
  let selectedIds = [];
  let currentGradebook = { exam: null, rows: [] };

  // ==================== AUTH & SIDEBAR DRAWER ====================
  const sidenav = document.getElementById("teacher-sidenav");
  const backdrop = document.getElementById("sidenav-backdrop");
  const mobileTopbar = document.getElementById("mobile-topbar");

  function closeDrawer() {
    sidenav.classList.remove("open");
    backdrop.classList.remove("open");
  }

  document.getElementById("btn-open-drawer").addEventListener("click", () => {
    sidenav.classList.add("open");
    backdrop.classList.add("open");
  });
  document.getElementById("btn-close-drawer").addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);

  async function setSignedInUI(user) {
    const authMsg = document.getElementById("auth-msg");
    if (user) {
      const { data: prof } = await sb
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!prof || prof.role !== "teacher") {
        currentUser = null;
        document.getElementById("auth-section").classList.remove("hidden");
        sidenav.classList.add("hidden");
        mobileTopbar.classList.remove("is-authed");
        document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
        if (authMsg) {
          authMsg.textContent = "Tài khoản này là tài khoản Học viên, không có quyền truy cập Cổng Giáo viên.";
        }
        return;
      }
    }

    currentUser = user;
    const isAuth = Boolean(user);

    document.getElementById("auth-section").classList.toggle("hidden", isAuth);
    sidenav.classList.toggle("hidden", !isAuth);
    mobileTopbar.classList.toggle("is-authed", isAuth);
    closeDrawer();

    if (isAuth) {
      if (authMsg) authMsg.textContent = "";
      const emailEl = document.getElementById("acc-current-email");
      if (emailEl) emailEl.textContent = user.email || "—";
      switchTab("builder");
      loadQuestionBank();
      loadMyExams();
    } else {
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    }
  }

  document.getElementById("btn-login").addEventListener("click", async () => {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const msg = document.getElementById("auth-msg");
    if (!email || !password) {
      msg.textContent = "Vui lòng nhập đầy đủ Email và Mật khẩu.";
      return;
    }
    msg.textContent = "Đang đăng nhập...";
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      msg.textContent = "Đăng nhập thất bại: " + error.message;
      return;
    }
    msg.textContent = "";
    await setSignedInUI(data.user);
    if (currentUser) showToast("Đăng nhập thành công!");
  });

  document.getElementById("btn-logout").addEventListener("click", async () => {
    await sb.auth.signOut();
    setSignedInUI(null);
    showToast("Đã đăng xuất.");
  });

  // Tabs
  function switchTab(tab) {
    document.querySelectorAll(".sidenav-btn[data-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${tab}`);
    });
    closeDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tab === "exams") loadMyExams();
    if (tab === "analytics") {
      loadAnalytics();
      startAnalyticsAutoRefresh();
    } else {
      stopAnalyticsAutoRefresh();
    }
    if (tab === "panda-mgr") loadPandaMessagesAdmin();
  }

  document.querySelectorAll(".sidenav-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ==================== QUESTION BANK ====================
  function extractLessonNum(lesson) {
    if (!lesson) return 999999;
    const m = String(lesson).match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 999998;
  }

  function extractPartNum(prompt) {
    if (!prompt) return 999999;
    const m = String(prompt).match(/Phần\s*(\d+)/i) || String(prompt).match(/Part\s*(\d+)/i);
    return m ? parseInt(m[1], 10) : 999999;
  }

  function sortQuestionsNaturally(list) {
    return [...list].sort((a, b) => {
      if (Boolean(a.is_system) !== Boolean(b.is_system)) {
        return a.is_system ? 1 : -1;
      }
      if (a.level !== b.level) return a.level - b.level;
      const la = extractLessonNum(a.lesson);
      const lb = extractLessonNum(b.lesson);
      if (la !== lb) return la - lb;
      if ((a.lesson || "") !== (b.lesson || "")) {
        return (a.lesson || "").localeCompare(b.lesson || "", "vi", { numeric: true });
      }
      const pa = extractPartNum(a.prompt);
      const pb = extractPartNum(b.prompt);
      if (pa !== pb) return pa - pb;
      const ca = a.created_at ? new Date(a.created_at).getTime() : 0;
      const cb = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (ca !== cb) return ca - cb;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  async function loadQuestionBank() {
    const { data, error } = await sb
      .from("questions")
      .select("id, code, is_system, level, skill, lesson, passage, prompt, zh, pinyin, options, answer, explain, created_at")
      .order("is_system", { ascending: true })
      .order("level", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      showToast("Lỗi tải thư viện câu hỏi: " + error.message);
      return;
    }
    allQuestions = sortQuestionsNaturally(data || []);
    document.getElementById("bank-count").textContent = allQuestions.length;

    // Populate Lesson dropdown dynamically
    const lessons = [...new Set(allQuestions.map((q) => q.lesson).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "vi", { numeric: true })
    );
    const lessonSel = document.getElementById("bank-filter-lesson");
    const prevVal = lessonSel.value;
    lessonSel.innerHTML =
      `<option value="all">Tất cả các bài</option>` +
      lessons.map((l) => `<option value="${escapeHTML(l)}">${escapeHTML(l)}</option>`).join("");
    if (lessons.includes(prevVal)) lessonSel.value = prevVal;

    renderTeacherBank();
  }

  function getFilteredBankQuestions() {
    const level = document.getElementById("bank-filter-level").value;
    const lesson = document.getElementById("bank-filter-lesson").value;
    const skill = document.getElementById("bank-filter-skill").value;
    const qText = document.getElementById("bank-search").value.trim().toLowerCase();

    let list = allQuestions;
    if (level !== "all") list = list.filter((q) => String(q.level) === level);
    if (lesson !== "all") list = list.filter((q) => q.lesson === lesson);
    if (skill !== "all") list = list.filter((q) => q.skill === skill);
    if (qText) {
      list = list.filter((q) =>
        `${q.zh || ""} ${q.pinyin || ""} ${q.prompt} ${q.lesson || ""} ${q.passage || ""} ${(q.options || []).join(" ")}`
          .toLowerCase()
          .includes(qText)
      );
    }
    return list;
  }

  function renderTeacherBank() {
    const list = getFilteredBankQuestions();

    const container = document.getElementById("teacher-bank-list");
    if (list.length === 0) {
      container.innerHTML = `<p class="muted">Không có câu hỏi nào khớp bộ lọc.</p>`;
      return;
    }

    container.innerHTML = list
      .map((q) => {
        const checked = selectedIds.includes(q.id);
        return `
          <label class="bank-item ${checked ? "is-selected" : ""}">
            <input type="checkbox" data-id="${escapeHTML(q.id)}" ${checked ? "checked" : ""} />
            <div class="bank-item-body">
              <div class="q-tags">
                <span class="badge badge-red">HSK ${q.level}</span>
                ${q.lesson ? `<span class="badge badge-green">${escapeHTML(q.lesson)}</span>` : ""}
                <span class="badge badge-gray">${SKILL_LABELS[q.skill] || q.skill}</span>
                ${!q.is_system ? `<span class="badge badge-amber">Tự soạn</span>` : ""}
              </div>
              <div class="bank-item-zh zh">${escapeHTML(q.zh || q.prompt)}</div>
              <div class="muted">${escapeHTML(q.prompt)} • Đáp án: <strong>${LETTERS[q.answer]}</strong></div>
            </div>
            ${
              !q.is_system
                ? `<button type="button" class="btn-remove-mini" data-del-q="${escapeHTML(q.id)}" title="Xóa vĩnh viễn câu tự soạn">🗑</button>`
                : ""
            }
          </label>
        `;
      })
      .join("");

    container.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.dataset.id;
        if (cb.checked) {
          if (!selectedIds.includes(id)) selectedIds.push(id);
        } else {
          selectedIds = selectedIds.filter((x) => x !== id);
        }
        cb.closest(".bank-item").classList.toggle("is-selected", cb.checked);
        renderSelectedSidebar();
      });
    });

    container.querySelectorAll("[data-del-q]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!confirm("Xóa vĩnh viễn câu hỏi tự soạn này khỏi máy chủ?")) return;
        const id = btn.dataset.delQ;
        const { error } = await sb.from("questions").delete().eq("id", id);
        if (error) {
          showToast("Không xóa được: " + error.message);
          return;
        }
        selectedIds = selectedIds.filter((x) => x !== id);
        showToast("Đã xóa câu hỏi.");
        loadQuestionBank();
      });
    });

    renderSelectedSidebar();
  }

  function renderSelectedSidebar() {
    const map = new Map(allQuestions.map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => map.get(id)).filter(Boolean);
    document.getElementById("selected-count-pill").textContent = `${selectedQs.length} câu`;
    const delCountEl = document.getElementById("del-selected-count");
    if (delCountEl) {
      const deletableCount = selectedQs.filter((q) => !q.is_system).length;
      delCountEl.textContent = deletableCount;
    }
    const listEl = document.getElementById("selected-questions-list");

    if (selectedQs.length === 0) {
      listEl.innerHTML = `<p class="muted">Chưa có câu hỏi nào. Hãy tích chọn hoặc bấm "Chọn ngẫu nhiên".</p>`;
      return;
    }

    listEl.innerHTML = selectedQs
      .map(
        (q, i) => `
        <div class="selected-item">
          <span class="selected-item-text">
            <strong>${i + 1}.</strong> [HSK ${q.level}] <span class="zh">${escapeHTML(q.zh || q.prompt)}</span>
          </span>
          <button class="btn-remove-mini" data-remove="${escapeHTML(q.id)}" title="Bỏ chọn">&times;</button>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedIds = selectedIds.filter((id) => id !== btn.dataset.remove);
        renderTeacherBank();
      });
    });
  }

  document.getElementById("bank-filter-level").addEventListener("change", renderTeacherBank);
  document.getElementById("bank-filter-lesson").addEventListener("change", renderTeacherBank);
  document.getElementById("bank-filter-skill").addEventListener("change", renderTeacherBank);
  document.getElementById("bank-search").addEventListener("input", renderTeacherBank);

  document.getElementById("btn-select-filtered").addEventListener("click", () => {
    const filtered = getFilteredBankQuestions();
    if (filtered.length === 0) {
      showToast("Không có câu hỏi nào trong bộ lọc hiện tại.");
      return;
    }
    let added = 0;
    filtered.forEach((q) => {
      if (!selectedIds.includes(q.id)) {
        selectedIds.push(q.id);
        added++;
      }
    });
    renderTeacherBank();
    showToast(`Đã thêm ${added} câu đang lọc vào đề (tổng ${selectedIds.length} câu).`);
  });

  document.getElementById("btn-auto-pick").addEventListener("click", () => {
    const pool = [...getFilteredBankQuestions()];

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    selectedIds = pool.slice(0, 10).map((q) => q.id);
    renderTeacherBank();
    showToast(`Đã chọn ngẫu nhiên ${selectedIds.length} câu hỏi.`);
  });

  document.getElementById("btn-clear-selected").addEventListener("click", () => {
    selectedIds = [];
    document.getElementById("share-link-box").classList.add("hidden");
    renderTeacherBank();
  });

  document.getElementById("btn-delete-selected").addEventListener("click", async () => {
    if (selectedIds.length === 0) {
      showToast("Vui lòng tích chọn ít nhất 1 câu hỏi để xóa.");
      return;
    }
    const map = new Map(allQuestions.map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => map.get(id)).filter(Boolean);
    const deletableIds = selectedQs.filter((q) => !q.is_system).map((q) => q.id);
    const systemCount = selectedQs.length - deletableIds.length;

    if (deletableIds.length === 0) {
      showToast("Các câu đang chọn đều là câu hệ thống mặc định nên không thể xóa. Chỉ xóa được câu hỏi tự soạn.");
      return;
    }

    const msg =
      systemCount > 0
        ? `Xóa vĩnh viễn ${deletableIds.length} câu hỏi tự soạn đang chọn khỏi máy chủ?\n(${systemCount} câu hệ thống mặc định sẽ được giữ lại)`
        : `Xóa vĩnh viễn ${deletableIds.length} câu hỏi đang chọn khỏi máy chủ? Hành động này không thể hoàn tác.`;

    if (!confirm(msg)) return;

    showToast(`Đang xóa ${deletableIds.length} câu hỏi...`);
    let deletedCount = 0;
    for (let i = 0; i < deletableIds.length; i += 100) {
      const chunk = deletableIds.slice(i, i + 100);
      const { error } = await sb.from("questions").delete().in("id", chunk);
      if (error) {
        showToast("Lỗi khi xóa hàng loạt: " + error.message);
        break;
      }
      deletedCount += chunk.length;
    }

    if (deletedCount > 0) {
      const deletedSet = new Set(deletableIds.slice(0, deletedCount));
      selectedIds = selectedIds.filter((id) => !deletedSet.has(id));
      showToast(`Đã xóa vĩnh viễn ${deletedCount} câu hỏi!`);
      await loadQuestionBank();
    }
  });

  // Đọc file Excel (.xlsx/.xls) hoặc CSV luôn chuẩn UTF-8 (không bao giờ lỗi font khi CSV thiếu BOM)
  async function readSpreadsheetWorkbook(file) {
    const buf = await file.arrayBuffer();
    const isCsv = /\.csv$|\.txt$/i.test(file.name || "");
    if (isCsv) {
      let text = new TextDecoder("utf-8").decode(buf);
      text = text.replace(/^\uFEFF/, "");
      return window.XLSX.read(text, { type: "string", raw: true });
    }
    return window.XLSX.read(buf, { type: "array" });
  }

  function hasBrokenEncoding(rows) {
    if (!rows || rows.length === 0) return false;
    let bad = 0;
    for (const r of rows) {
      const joined = Object.values(r).join(" ");
      if (/\uFFFD/.test(joined) || /\?\?/.test(joined)) bad++;
    }
    return bad >= Math.max(2, Math.ceil(rows.length * 0.2));
  }

  // Bulk Import Excel / CSV
  document.getElementById("btn-download-template").addEventListener("click", () => {
    const header = ["level", "lesson", "skill", "passage", "prompt", "zh", "pinyin", "opt_a", "opt_b", "opt_c", "opt_d", "answer", "explain"];
    const sample1 = [1, "Bài 01", "vocab", "", "Chọn nghĩa đúng của từ:", "朋友", "péngyou", "Bạn bè", "Giáo viên", "Học sinh", "Bác sĩ", "A", "朋友 (péngyou) nghĩa là bạn bè."];
    const sample2 = [2, "Bài 05", "fill", "", "Chọn từ điền vào chỗ trống:", "我___去过北京。", "Wǒ ___ qùguo Běijīng.", "不", "没", "很", "也", "B", "Phủ định của V+过 dùng 没."];
    if (typeof window.XLSX !== "undefined") {
      const wb = window.XLSX.utils.book_new();
      const ws = window.XLSX.utils.aoa_to_sheet([header, sample1, sample2]);
      window.XLSX.utils.book_append_sheet(wb, ws, "CauHoi");
      window.XLSX.writeFile(wb, "mau-nhap-cau-hoi-hsk.xlsx");
      showToast("Đã tải file mẫu Excel (.xlsx — lưu bằng Excel không bao giờ lỗi font).");
      return;
    }
    const rows = [header, sample1, sample2]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + rows], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mau-nhap-cau-hoi-hsk.csv";
    a.click();
    showToast("Đã tải file mẫu CSV UTF-8.");
  });

  document.getElementById("input-import-excel").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !currentUser) return;

    if (typeof window.XLSX === "undefined") {
      showToast("Không tải được thư viện đọc Excel. Vui lòng tải lại trang.");
      return;
    }

    try {
      const wb = await readSpreadsheetWorkbook(file);
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      let rawRows = window.XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

      // Hỗ trợ tự động file Excel/CSV bị gộp toàn bộ dòng CSV vào 1 cột A duy nhất
      if (rawRows.length > 0) {
        const keys = Object.keys(rawRows[0]);
        if (keys.length === 1 && keys[0].includes(",")) {
          const aoa = window.XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });
          const csvText = aoa.map((row) => String(row[0] ?? "")).filter(Boolean).join("\n");
          const reWb = window.XLSX.read(csvText, { type: "string", raw: true });
          rawRows = window.XLSX.utils.sheet_to_json(reWb.Sheets[reWb.SheetNames[0]], { defval: "" });
        }
      }

      if (!rawRows || rawRows.length === 0) {
        showToast("File không có dữ liệu câu hỏi.");
        return;
      }

      if (hasBrokenEncoding(rawRows)) {
        alert(
          "Phát hiện file này đã bị lỗi font (chữ Hán / tiếng Việt bị biến thành dấu '??' do lưu CSV thường bằng Excel).\n\n" +
          "Cách khắc phục:\n" +
          "1. Không lưu bằng 'CSV (Comma delimited)' trong Excel.\n" +
          "2. Hãy lưu dưới dạng Excel Workbook (.xlsx) hoặc 'CSV UTF-8 (Comma delimited)' rồi tải lên lại!"
        );
        return;
      }

      const VALID_SKILLS = new Set(["vocab", "fill", "grammar", "reading"]);
      const ANSWER_MAP = { A: 0, B: 1, C: 2, D: 3, "0": 0, "1": 1, "2": 2, "3": 3 };
      const toInsert = [];

      for (const r of rawRows) {
        const level = parseInt(r.level ?? r.HSK ?? r.cap_do ?? 1, 10);
        const skillRaw = String(r.skill ?? r.dang_bai ?? "vocab").trim().toLowerCase();
        const skill = VALID_SKILLS.has(skillRaw) ? skillRaw : "vocab";
        const passage = String(r.passage ?? r.doan_van ?? "").trim() || null;
        const prompt = String(r.prompt ?? r.cau_hoi ?? "Chọn đáp án đúng:").trim() || "Chọn đáp án đúng:";
        let lesson = String(r.lesson ?? r["Bài"] ?? r.bai ?? "").trim() || null;
        if (!lesson) {
          const lm = prompt.match(/\[(Bài\s*\d+)/i);
          if (lm) lesson = lm[1].trim();
        }
        const zh = String(r.zh ?? r.tieng_trung ?? "").trim() || null;
        const pinyin = String(r.pinyin ?? "").trim() || null;
        const optA = String(r.opt_a ?? r.A ?? r.a ?? "").trim();
        const optB = String(r.opt_b ?? r.B ?? r.b ?? "").trim();
        const optC = String(r.opt_c ?? r.C ?? r.c ?? "").trim();
        const optD = String(r.opt_d ?? r.D ?? r.d ?? "").trim();
        const ansKey = String(r.answer ?? r.dap_an ?? "A").trim().toUpperCase();
        const answer = ansKey in ANSWER_MAP ? ANSWER_MAP[ansKey] : 0;
        const explain = String(r.explain ?? r.giai_thich ?? "").trim() || "Đáp án do giáo viên thiết lập.";

        if (!optA || !optB || !optC || !optD) continue;
        if (Number.isNaN(level) || level < 1 || level > 6) continue;

        toInsert.push({
          owner_id: currentUser.id,
          is_system: false,
          level,
          skill,
          lesson,
          passage,
          prompt,
          zh,
          pinyin,
          options: [optA, optB, optC, optD],
          answer,
          explain
        });
      }

      if (toInsert.length === 0) {
        showToast("Không có dòng hợp lệ nào. Hãy kiểm tra tên cột theo file mẫu.");
        return;
      }

      showToast(`Đang nạp ${toInsert.length} câu hỏi lên máy chủ...`);
      // Insert in chunks of 100
      let insertedCount = 0;
      for (let i = 0; i < toInsert.length; i += 100) {
        const chunk = toInsert.slice(i, i + 100);
        const { error } = await sb.from("questions").insert(chunk);
        if (error) {
          showToast(`Lỗi khi nạp dòng ${i + 1}: ` + error.message);
          break;
        }
        insertedCount += chunk.length;
      }

      if (insertedCount > 0) {
        showToast(`Đã nhập thành công ${insertedCount} câu hỏi lên máy chủ!`);
        await loadQuestionBank();
      }
    } catch (err) {
      showToast("Lỗi đọc file Excel/CSV: " + (err.message || err));
    }
  });

  // Custom Question
  document.getElementById("btn-open-custom-q").addEventListener("click", () => {
    document.getElementById("custom-q-card").classList.remove("hidden");
  });
  document.getElementById("btn-close-custom-q").addEventListener("click", () => {
    document.getElementById("custom-q-card").classList.add("hidden");
  });

  document.getElementById("btn-save-custom-q").addEventListener("click", async () => {
    if (!currentUser) return;
    const level = parseInt(document.getElementById("cq-level").value, 10);
    const skill = document.getElementById("cq-skill").value;
    const lesson = document.getElementById("cq-lesson").value.trim() || null;
    const passage = document.getElementById("cq-passage").value.trim() || null;
    const prompt = document.getElementById("cq-prompt").value.trim() || "Chọn đáp án đúng:";
    const zh = document.getElementById("cq-zh").value.trim() || null;
    const pinyin = document.getElementById("cq-pinyin").value.trim() || null;
    const options = [0, 1, 2, 3].map((i) => document.getElementById(`cq-opt-${i}`).value.trim());
    const answer = parseInt(document.getElementById("cq-answer").value, 10);
    const explain = document.getElementById("cq-explain").value.trim() || "Đáp án do giáo viên thiết lập.";

    if ((!prompt && !zh) || options.some((o) => !o)) {
      showToast("Vui lòng nhập nội dung câu hỏi và đủ 4 đáp án A, B, C, D.");
      return;
    }

    const { data, error } = await sb
      .from("questions")
      .insert({
        owner_id: currentUser.id,
        is_system: false,
        level,
        skill,
        lesson,
        passage,
        prompt,
        zh,
        pinyin,
        options,
        answer,
        explain
      })
      .select("id")
      .single();

    if (error) {
      showToast("Lỗi lưu câu hỏi: " + error.message);
      return;
    }

    selectedIds.push(data.id);
    ["cq-passage", "cq-prompt", "cq-zh", "cq-pinyin", "cq-opt-0", "cq-opt-1", "cq-opt-2", "cq-opt-3", "cq-explain"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    document.getElementById("custom-q-card").classList.add("hidden");
    showToast("Đã lưu câu hỏi lên máy chủ!");
    await loadQuestionBank();
  });

  // ==================== PUBLISH EXAM TO SERVER ====================
  function generateSlug() {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return `hsk-${s}`;
  }

  document.getElementById("btn-publish-exam").addEventListener("click", async () => {
    if (!currentUser) return;
    if (selectedIds.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 câu hỏi cho đề thi.");
      return;
    }

    const title = document.getElementById("exam-title").value.trim() || "Bài kiểm tra HSK";
    const note = document.getElementById("exam-note").value.trim() || null;
    const timeMin = Math.max(0, parseInt(document.getElementById("exam-time").value, 10) || 0);
    const pinyinMode = document.getElementById("exam-pinyin").value;
    const slug = generateSlug();

    const btn = document.getElementById("btn-publish-exam");
    btn.disabled = true;
    btn.textContent = "Đang lưu đề lên máy chủ...";

    const { data: exam, error: examErr } = await sb
      .from("exams")
      .insert({
        slug,
        teacher_id: currentUser.id,
        title,
        note,
        time_limit_min: timeMin,
        pinyin_mode: pinyinMode,
        is_active: true
      })
      .select("id, slug")
      .single();

    if (examErr) {
      btn.disabled = false;
      btn.textContent = "Lưu đề & Tạo link gửi học viên";
      showToast("Lỗi tạo đề: " + examErr.message);
      return;
    }

    const eqRows = selectedIds.map((qid, idx) => ({
      exam_id: exam.id,
      question_id: qid,
      position: idx
    }));

    const { error: eqErr } = await sb.from("exam_questions").insert(eqRows);

    btn.disabled = false;
    btn.textContent = "Lưu đề & Tạo link gửi học viên";

    if (eqErr) {
      showToast("Lỗi lưu câu hỏi vào đề: " + eqErr.message);
      return;
    }

    const baseDir = window.location.href.replace(/teacher\.html.*$/, "");
    const shareUrl = `${baseDir}?exam=${exam.slug}`;

    document.getElementById("share-link-input").value = shareUrl;
    document.getElementById("share-code-hint").textContent =
      `Mã đề: ${exam.slug} • Đáp án được giấu hoàn toàn trên máy chủ và điểm học viên sẽ hiện trong mục "Đề đã tạo & Bảng điểm".`;
    document.getElementById("share-link-box").classList.remove("hidden");
    showToast("Đã lưu đề thành công! Hãy sao chép link gửi học viên.");
    loadMyExams();
  });

  document.getElementById("btn-copy-link").addEventListener("click", async () => {
    const input = document.getElementById("share-link-input");
    try {
      await navigator.clipboard.writeText(input.value);
      showToast("Đã sao chép link đề thi!");
    } catch {
      input.select();
      document.execCommand("copy");
      showToast("Đã sao chép link!");
    }
  });

  // ==================== PRINT EXAM ====================
  function printExam(includeAnswers) {
    const map = new Map(allQuestions.map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => map.get(id)).filter(Boolean);
    if (selectedQs.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 câu hỏi trước khi in.");
      return;
    }

    const title = document.getElementById("exam-title").value.trim() || "Đề kiểm tra HSK";
    const note = document.getElementById("exam-note").value.trim();
    const timeMin = parseInt(document.getElementById("exam-time").value, 10) || 0;
    const showPinyin = document.getElementById("exam-pinyin").value !== "off";

    const questionsHTML = selectedQs
      .map(
        (q, i) => `
        <div class="print-q">
          <div><strong>Câu ${i + 1} (HSK ${q.level}):</strong> ${escapeHTML(q.prompt)}</div>
          ${q.passage ? `<div class="zh" style="margin:4px 0; padding:6px 8px; background:#f5f5f5;">${escapeHTML(q.passage)}</div>` : ""}
          ${q.zh ? `<div class="zh" style="font-size:16px; margin-top:2px;">${escapeHTML(q.zh)}</div>` : ""}
          ${showPinyin && q.pinyin ? `<div style="font-size:12px; color:#555;">${escapeHTML(q.pinyin)}</div>` : ""}
          <div class="print-opts">
            ${q.options.map((opt, idx) => `<div class="zh">${LETTERS[idx]}. ${escapeHTML(opt)}</div>`).join("")}
          </div>
        </div>
      `
      )
      .join("");

    const keyHTML = includeAnswers
      ? `
        <div class="print-key">
          <h3>ĐÁP ÁN &amp; GIẢI THÍCH (DÀNH CHO GIÁO VIÊN)</h3>
          ${selectedQs
            .map(
              (q, i) =>
                `<div style="font-size:13px; margin-bottom:4px;"><strong>Câu ${i + 1}: ${LETTERS[q.answer]}</strong> — ${escapeHTML(q.explain || "")}</div>`
            )
            .join("")}
        </div>
      `
      : "";

    document.getElementById("print-sheet").innerHTML = `
      <div class="print-header">
        <h1>${escapeHTML(title)}</h1>
        ${note ? `<div style="font-size:13px;">${escapeHTML(note)}</div>` : ""}
        <div class="print-student-info">
          <span>Họ tên học viên: ___________________________</span>
          <span>Thời gian: ${timeMin > 0 ? timeMin + " phút" : "Không giới hạn"}</span>
          <span>Điểm: ______ / ${selectedQs.length}</span>
        </div>
      </div>
      ${questionsHTML}
      ${keyHTML}
    `;
    window.print();
  }

  document.getElementById("btn-print-student").addEventListener("click", () => printExam(false));
  document.getElementById("btn-print-answer").addEventListener("click", () => printExam(true));

  // ==================== MY EXAMS & GRADEBOOK ====================
  async function loadMyExams() {
    if (!currentUser) return;
    const { data, error } = await sb
      .from("exams")
      .select("id, slug, title, time_limit_min, is_active, created_at, teacher_id, submissions(count)")
      .order("created_at", { ascending: false });

    if (error) {
      showToast("Lỗi tải danh sách đề: " + error.message);
      return;
    }

    const container = document.getElementById("exams-list");
    if (!data || data.length === 0) {
      container.innerHTML = `<p class="muted">Bạn chưa tạo đề thi nào. Hãy qua tab "Tạo đề mới" để tạo đề đầu tiên nhé!</p>`;
      return;
    }

    // Lấy tên hiển thị người tạo từ profiles (nếu có)
    const creatorIds = [...new Set(data.map((ex) => ex.teacher_id).filter(Boolean))];
    const creatorMap = new Map();
    if (creatorIds.length > 0) {
      const { data: profs } = await sb
        .from("profiles")
        .select("id, full_name")
        .in("id", creatorIds);
      (profs || []).forEach((p) => creatorMap.set(p.id, p.full_name));
    }

    const baseDir = window.location.href.replace(/teacher\.html.*$/, "");

    container.innerHTML = data
      .map((ex) => {
        const subCount = ex.submissions?.[0]?.count ?? 0;
        const shareUrl = `${baseDir}?exam=${ex.slug}`;
        const createdStr = ex.created_at
          ? new Date(ex.created_at).toLocaleString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              day: "2-digit",
              month: "2-digit",
              year: "numeric"
            })
          : "—";
        const creatorName =
          creatorMap.get(ex.teacher_id) ||
          (ex.teacher_id === currentUser.id ? currentUser.email : "Giáo viên");
        const creatorLabel =
          ex.teacher_id === currentUser.id && currentUser.email && creatorName !== currentUser.email
            ? `${creatorName} (${currentUser.email})`
            : creatorName;
        return `
          <div class="history-row">
            <div>
              <strong>${escapeHTML(ex.title)}</strong>
              <div class="muted">
                Mã đề: <code>${escapeHTML(ex.slug)}</code> •
                ${subCount} lượt nộp •
                ${ex.is_active ? `<span style="color:var(--green); font-weight:600;">Đang mở</span>` : `<span style="color:var(--primary); font-weight:600;">Đã khóa</span>`}
              </div>
              <div class="muted" style="font-size:12.5px; margin-top:2px;">
                🕒 Tạo lúc: ${escapeHTML(createdStr)} • 👤 Người tạo: <strong>${escapeHTML(creatorLabel)}</strong>
              </div>
            </div>
            <div class="actions-row">
              <button class="btn btn-primary btn-sm" data-open-gb="${escapeHTML(ex.id)}" data-title="${escapeHTML(ex.title)}">Xem điểm (${subCount})</button>
              <button class="btn btn-secondary btn-sm" data-copy-url="${escapeHTML(shareUrl)}">Copy link</button>
              <button class="btn btn-ghost btn-sm" data-toggle-active="${escapeHTML(ex.id)}" data-active="${ex.is_active}">${ex.is_active ? "Khóa đề" : "Mở lại"}</button>
              <button class="btn btn-ghost btn-sm" data-del-exam="${escapeHTML(ex.id)}" style="color:var(--primary);">Xóa</button>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-open-gb]").forEach((btn) => {
      btn.addEventListener("click", () => openGradebook(btn.dataset.openGb, btn.dataset.title));
    });

    container.querySelectorAll("[data-copy-url]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(btn.dataset.copyUrl);
        showToast("Đã sao chép link đề thi!");
      });
    });

    container.querySelectorAll("[data-toggle-active]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const nextVal = btn.dataset.active !== "true";
        const { error: uErr } = await sb
          .from("exams")
          .update({ is_active: nextVal })
          .eq("id", btn.dataset.toggleActive);
        if (uErr) return showToast("Lỗi: " + uErr.message);
        showToast(nextVal ? "Đã mở lại đề thi." : "Đã khóa nhận bài.");
        loadMyExams();
      });
    });

    container.querySelectorAll("[data-del-exam]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Xóa đề thi này và toàn bộ bảng điểm liên quan?")) return;
        const { error: dErr } = await sb.from("exams").delete().eq("id", btn.dataset.delExam);
        if (dErr) return showToast("Lỗi xóa: " + dErr.message);
        document.getElementById("gradebook-card").classList.add("hidden");
        showToast("Đã xóa đề thi.");
        loadMyExams();
      });
    });
  }

  async function openGradebook(examId, title) {
    document.getElementById("submission-detail-card").classList.add("hidden");
    const { data, error } = await sb
      .from("submissions")
      .select("id, student_name, student_class, answers, correct_count, total_count, score_pct, duration_sec, submitted_at")
      .eq("exam_id", examId)
      .order("submitted_at", { ascending: false });

    if (error) {
      showToast("Lỗi tải bảng điểm: " + error.message);
      return;
    }

    const rows = data || [];
    currentGradebook = { exam: { id: examId, title }, rows };

    document.getElementById("gradebook-title").textContent = `Bảng điểm: ${title}`;
    const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.score_pct, 0) / rows.length) : 0;
    document.getElementById("gradebook-stats").textContent = `Tổng số bài nộp: ${rows.length} • Điểm trung bình: ${avg}%`;

    const tbody = document.getElementById("gradebook-tbody");
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="muted" style="text-align:center; padding:18px;">Chưa có học viên nào nộp bài.</td></tr>`;
    } else {
      tbody.innerHTML = rows
        .map((r, i) => {
          const m = Math.floor(r.duration_sec / 60);
          const s = r.duration_sec % 60;
          return `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${escapeHTML(r.student_name)}</strong></td>
              <td>${escapeHTML(r.student_class || "—")}</td>
              <td>${r.correct_count}/${r.total_count}</td>
              <td><span class="badge ${r.score_pct >= 65 ? "badge-green" : "badge-amber"}">${r.score_pct}%</span></td>
              <td>${m}p ${s}s</td>
              <td>${new Date(r.submitted_at).toLocaleString("vi-VN")}</td>
              <td><button class="btn btn-secondary btn-sm" data-view-sub="${i}">Xem bài làm</button></td>
            </tr>
          `;
        })
        .join("");

      tbody.querySelectorAll("[data-view-sub]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const row = rows[parseInt(btn.dataset.viewSub, 10)];
          if (row) openSubmissionDetail(examId, title, row);
        });
      });
    }

    document.getElementById("gradebook-card").classList.remove("hidden");
    document.getElementById("gradebook-card").scrollIntoView({ behavior: "smooth" });
  }

  async function openSubmissionDetail(examId, examTitle, submission) {
    const { data, error } = await sb
      .from("exam_questions")
      .select("position, questions(id, level, skill, passage, prompt, zh, pinyin, options, answer, explain)")
      .eq("exam_id", examId)
      .order("position", { ascending: true });

    if (error) {
      showToast("Lỗi tải chi tiết bài làm: " + error.message);
      return;
    }

    const ansObj = submission.answers || {};
    document.getElementById("sub-detail-title").textContent =
      `Bài làm của ${submission.student_name} — ${examTitle}`;
    document.getElementById("sub-detail-meta").textContent =
      `Lớp: ${submission.student_class || "—"} • Kết quả: ${submission.correct_count}/${submission.total_count} (${submission.score_pct}%) • Nộp lúc: ${new Date(submission.submitted_at).toLocaleString("vi-VN")}`;

    const listEl = document.getElementById("sub-detail-list");
    const qs = (data || []).map((row) => row.questions).filter(Boolean);

    if (qs.length === 0) {
      listEl.innerHTML = `<p class="muted">Không tìm thấy câu hỏi của đề này (có thể câu hỏi đã bị xóa).</p>`;
    } else {
      listEl.innerHTML = qs
        .map((q, idx) => {
          const rawChosen = ansObj[q.id];
          const hasChosen = rawChosen !== undefined && rawChosen !== null && rawChosen !== "";
          const chosen = hasChosen ? parseInt(rawChosen, 10) : -1;
          const isCorrect = chosen === q.answer;

          const statusBadge = !hasChosen
            ? `<span class="badge badge-gray">Bỏ trống</span>`
            : isCorrect
              ? `<span class="badge badge-green">Đúng ✓</span>`
              : `<span class="badge badge-red">Sai ✗ (Chọn ${LETTERS[chosen] || "?"})</span>`;

          const optsHTML = (q.options || [])
            .map((opt, optIdx) => {
              let cls = "option-btn";
              if (optIdx === q.answer) cls += " correct";
              else if (optIdx === chosen && chosen !== q.answer) cls += " wrong";
              return `
                <div class="${cls}" style="cursor:default;">
                  <span class="opt-letter">${LETTERS[optIdx]}</span>
                  <span class="zh">${escapeHTML(opt)}</span>
                </div>
              `;
            })
            .join("");

          return `
            <article class="q-card">
              <div class="q-header">
                <div class="q-tags">
                  <span class="q-num">Câu ${idx + 1}</span>
                  ${statusBadge}
                </div>
                <span class="muted">Đáp án đúng: <strong>${LETTERS[q.answer]}</strong></span>
              </div>
              ${q.passage ? `<div class="q-passage zh">${escapeHTML(q.passage)}</div>` : ""}
              <div class="q-prompt">${escapeHTML(q.prompt)}</div>
              ${q.zh ? `<div class="q-zh zh">${escapeHTML(q.zh)}</div>` : ""}
              <div class="options-grid">${optsHTML}</div>
            </article>
          `;
        })
        .join("");
    }

    document.getElementById("submission-detail-card").classList.remove("hidden");
    document.getElementById("submission-detail-card").scrollIntoView({ behavior: "smooth" });
  }

  document.getElementById("btn-close-sub-detail").addEventListener("click", () => {
    document.getElementById("submission-detail-card").classList.add("hidden");
  });

  // ==================== ANALYTICS ====================
  let cachedVisits = [];
  let onlineSessionsMap = new Map();
  let onlineRealtimeChannel = null;
  let onlineTickTimer = null;
  let analyticsRefreshTimer = null;

  function renderOnlineSessionsTable() {
    const cutoffMs = Date.now() - 2 * 60 * 1000;
    const rows = [...onlineSessionsMap.values()]
      .filter((r) => new Date(r.last_seen_at).getTime() >= cutoffMs)
      .sort((a, b) => new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime());

    const statEl = document.getElementById("stat-online");
    const cntEl = document.getElementById("online-list-count");
    if (statEl) statEl.textContent = rows.length;
    if (cntEl) cntEl.textContent = rows.length;

    const tbody = document.getElementById("online-sessions-tbody");
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="muted" style="text-align:center; padding:16px;">Hiện chưa có thiết bị nào đang online.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((r) => {
        const accHtml = r.user_email
          ? `<strong>${escapeHTML(r.user_name || r.user_email.split("@")[0])}</strong>
             <span class="badge ${r.user_role === "teacher" ? "badge-red" : "badge-green"}" style="font-size:10px; margin-left:4px;">${r.user_role === "teacher" ? "GV" : "HV"}</span>
             <div class="muted" style="font-size:11.5px;">${escapeHTML(r.user_email)}</div>`
          : `<span class="muted">Khách vãng lai</span>`;
        return `
          <tr>
            <td>${accHtml}</td>
            <td><strong>${escapeHTML(r.page)}</strong></td>
            <td><code>${escapeHTML(r.ip_address || "—")}</code></td>
            <td>${escapeHTML(r.device_type)}</td>
            <td>${escapeHTML(r.os_name)}</td>
            <td>${escapeHTML(r.browser_name)}</td>
            <td><span class="badge badge-green">🟢 ${formatAgo(r.last_seen_at)}</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function startAnalyticsAutoRefresh() {
    stopAnalyticsAutoRefresh();

    // 1. Kênh WebSocket Realtime: cập nhật tức thì (<1s) khi có người vào/đổi trang/thoát
    const statusBadge = document.getElementById("online-rt-status");
    onlineRealtimeChannel = sb
      .channel("online-sessions-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "active_sessions" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldId = payload.old?.device_id;
            if (oldId) onlineSessionsMap.delete(oldId);
          } else if (payload.new && payload.new.device_id) {
            onlineSessionsMap.set(payload.new.device_id, payload.new);
          }
          renderOnlineSessionsTable();
        }
      )
      .subscribe((status) => {
        if (!statusBadge) return;
        if (status === "SUBSCRIBED") {
          statusBadge.textContent = "● Trực tiếp (Realtime)";
          statusBadge.className = "badge badge-green";
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          statusBadge.textContent = "● Đang đồng bộ...";
          statusBadge.className = "badge badge-amber";
        }
      });

    // 2. Đồng hồ nhẹ mỗi 1 giây cập nhật nhãn "X giây trước" và tự ẩn phiên quá 2 phút (không tốn request)
    onlineTickTimer = setInterval(() => {
      if (!document.hidden && currentUser && document.getElementById("view-analytics")?.classList.contains("active")) {
        renderOnlineSessionsTable();
      }
    }, 1000);

    // 3. Dự phòng đồng bộ lại danh sách mỗi 30 giây nếu mạng chập chờn
    analyticsRefreshTimer = setInterval(() => {
      if (!document.hidden && currentUser && document.getElementById("view-analytics")?.classList.contains("active")) {
        loadOnlineSessions();
      }
    }, 30000);
  }

  function stopAnalyticsAutoRefresh() {
    if (onlineRealtimeChannel) {
      sb.removeChannel(onlineRealtimeChannel);
      onlineRealtimeChannel = null;
    }
    if (onlineTickTimer) {
      clearInterval(onlineTickTimer);
      onlineTickTimer = null;
    }
    if (analyticsRefreshTimer) {
      clearInterval(analyticsRefreshTimer);
      analyticsRefreshTimer = null;
    }
  }

  function formatAgo(iso) {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 10) return "Vừa xong";
    if (diffSec < 60) return `${diffSec} giây trước`;
    const mins = Math.floor(diffSec / 60);
    return `${mins} phút trước`;
  }

  async function loadOnlineSessions() {
    if (!currentUser) return;
    const cutoffIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data, error } = await sb
      .from("active_sessions")
      .select("device_id, user_name, user_email, user_role, page, ip_address, device_type, os_name, browser_name, last_seen_at")
      .gte("last_seen_at", cutoffIso)
      .order("last_seen_at", { ascending: false })
      .limit(200);

    if (error) return;
    onlineSessionsMap = new Map((data || []).map((r) => [r.device_id, r]));
    renderOnlineSessionsTable();
  }

  async function loadAnalytics() {
    if (!currentUser) return;
    loadOnlineSessions();
    const { data, error } = await sb
      .from("page_visits")
      .select("id, page, ip_address, device_type, os_name, browser_name, screen_size, visited_at")
      .order("visited_at", { ascending: false })
      .limit(500);

    if (error) {
      showToast("Lỗi tải thống kê truy cập: " + error.message);
      return;
    }

    const rows = data || [];
    cachedVisits = rows;

    const now = Date.now();
    const todayStr = new Date().toLocaleDateString("vi-VN");
    const todayCount = rows.filter((r) => new Date(r.visited_at).toLocaleDateString("vi-VN") === todayStr).length;
    const sevenDaysCount = rows.filter((r) => now - new Date(r.visited_at).getTime() <= 7 * 86400 * 1000).length;
    const uniqueIps = new Set(rows.map((r) => r.ip_address).filter(Boolean)).size;

    document.getElementById("stat-total").textContent = rows.length;
    document.getElementById("stat-today").textContent = todayCount;
    document.getElementById("stat-7d").textContent = sevenDaysCount;
    document.getElementById("stat-ips").textContent = uniqueIps;

    const renderChips = (elId, key) => {
      const counts = {};
      rows.forEach((r) => {
        const k = r[key] || "Khác";
        counts[k] = (counts[k] || 0) + 1;
      });
      const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      document.getElementById(elId).innerHTML = sorted.length
        ? sorted.map(([k, v]) => `<span class="badge badge-gray">${escapeHTML(k)}: <strong>${v}</strong></span>`).join("")
        : `<span class="muted">Chưa có dữ liệu</span>`;
    };

    renderChips("stat-devices", "device_type");
    renderChips("stat-browsers", "browser_name");
    renderChips("stat-pages", "page");

    const tbody = document.getElementById("analytics-tbody");
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="muted" style="text-align:center; padding:18px;">Chưa có lượt truy cập nào được ghi nhận.</td></tr>`;
    } else {
      tbody.innerHTML = rows
        .slice(0, 200)
        .map(
          (r) => `
          <tr>
            <td>${new Date(r.visited_at).toLocaleString("vi-VN")}</td>
            <td><strong>${escapeHTML(r.page)}</strong></td>
            <td><code>${escapeHTML(r.ip_address || "—")}</code></td>
            <td>${escapeHTML(r.device_type)}</td>
            <td>${escapeHTML(r.os_name)}</td>
            <td>${escapeHTML(r.browser_name)}</td>
            <td>${escapeHTML(r.screen_size || "—")}</td>
          </tr>
        `
        )
        .join("");
    }
  }

  document.getElementById("btn-refresh-analytics").addEventListener("click", loadAnalytics);
  document.getElementById("btn-export-analytics-csv").addEventListener("click", () => {
    if (!cachedVisits.length) return showToast("Chưa có dữ liệu thống kê để xuất.");
    const header = ["Thời gian", "Trang", "IP", "Thiết bị", "Hệ điều hành", "Trình duyệt", "Màn hình"];
    const lines = [
      header.join(","),
      ...cachedVisits.map((r) =>
        [
          new Date(r.visited_at).toLocaleString("vi-VN"),
          r.page,
          r.ip_address || "",
          r.device_type,
          r.os_name,
          r.browser_name,
          r.screen_size || ""
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(",")
      )
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "thong-ke-truy-cap-hsk.csv";
    a.click();
    showToast("Đã xuất file thống kê CSV!");
  });

  document.getElementById("btn-refresh-exams").addEventListener("click", loadMyExams);
  document.getElementById("btn-close-gradebook").addEventListener("click", () => {
    document.getElementById("gradebook-card").classList.add("hidden");
  });

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const { exam, rows } = currentGradebook;
    if (!exam || rows.length === 0) {
      showToast("Chưa có dữ liệu để xuất.");
      return;
    }
    const header = ["STT", "Học viên", "Lớp", "Số câu đúng", "Tổng số câu", "Điểm (%)", "Thời gian (giây)", "Nộp lúc"];
    const lines = [
      header.join(","),
      ...rows.map((r, i) =>
        [
          i + 1,
          `"${String(r.student_name).replace(/"/g, '""')}"`,
          `"${String(r.student_class || "").replace(/"/g, '""')}"`,
          r.correct_count,
          r.total_count,
          r.score_pct,
          r.duration_sec,
          `"${new Date(r.submitted_at).toLocaleString("vi-VN")}"`
        ].join(",")
      )
    ];
    const csv = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bang-diem-${exam.title.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    showToast("Đã tải file bảng điểm CSV!");
  });

  // ==================== HSK 3.0 VOCABULARY MANAGER ====================
  document.getElementById("btn-save-vocab").addEventListener("click", async () => {
    if (!currentUser) return;
    const hanzi = document.getElementById("vm-hanzi").value.trim();
    const pinyin = document.getElementById("vm-pinyin").value.trim();
    const pos = document.getElementById("vm-pos").value.trim();
    const level = document.getElementById("vm-level").value;
    const meaning_vi = document.getElementById("vm-meaning").value.trim();
    const example_zh = document.getElementById("vm-ex-zh").value.trim() || null;
    const example_pinyin = document.getElementById("vm-ex-pinyin").value.trim() || null;
    const example_vi = document.getElementById("vm-ex-vi").value.trim() || null;

    if (!hanzi || !pinyin || !meaning_vi) {
      showToast("Vui lòng nhập ít nhất Chữ Hán, Pinyin và Nghĩa tiếng Việt.");
      return;
    }

    const { error } = await sb.from("hsk3_vocabulary").upsert(
      {
        hanzi,
        pinyin,
        pos,
        meaning_vi,
        example_zh,
        example_pinyin,
        example_vi,
        level,
        is_system: false,
        owner_id: currentUser.id
      },
      { onConflict: "hanzi,level" }
    );

    if (error) {
      showToast("Lỗi lưu từ vựng: " + error.message);
      return;
    }

    ["vm-hanzi", "vm-pinyin", "vm-pos", "vm-meaning", "vm-ex-zh", "vm-ex-pinyin", "vm-ex-vi"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    showToast("Đã lưu từ vựng HSK 3.0 lên máy chủ!");
  });

  document.getElementById("btn-download-vocab-template").addEventListener("click", () => {
    const headers = [
      "STT", "Từ mới", "Phiên âm", "Từ loại", "Giải thích",
      "Ôn từ vựng", "Check", "Ví dụ (chữ Hán)", "Phiên âm ví dụ", "Dịch ví dụ"
    ];
    if (typeof window.XLSX !== "undefined") {
      const wb = window.XLSX.utils.book_new();
      const samples = {
        HSK1: [
          headers,
          [1, "爱", "ài", "动词", "Yêu, thích", "", '=IF(F2="","",IF(B2=F2,"True","False"))', "妈妈，我爱你。", "Māma, wǒ ài nǐ.", "Mẹ ơi, con yêu mẹ."]
        ],
        HSK2: [
          headers,
          [1, "吧", "ba", "助词", "Đi, nhé, nhỉ", "", '=IF(F2="","",IF(B2=F2,"True","False"))', "我们走吧。", "Wǒmen zǒu ba.", "Chúng ta đi thôi."]
        ],
        HSK3: [headers],
        HSK4: [headers],
        HSK5: [headers],
        HSK6: [headers]
      };
      for (const [sheetName, rows] of Object.entries(samples)) {
        const ws = window.XLSX.utils.aoa_to_sheet(rows);
        window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
      }
      window.XLSX.writeFile(wb, "mau-tu-vung-hsk1-6.xlsx");
      showToast("Đã tải file mẫu Excel 6 sheet (HSK1–HSK6, 10 cột chuẩn).");
      return;
    }
    const sample1 = [1, "爱", "ài", "动词", "Yêu, thích", "", "", "妈妈，我爱你。", "Māma, wǒ ài nǐ.", "Mẹ ơi, con yêu mẹ."];
    const csv =
      "\uFEFF" +
      [headers, sample1]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mau-tu-vung-hsk1-6.csv";
    a.click();
    showToast("Đã tải file mẫu Từ vựng HSK (10 cột chuẩn).");
  });

  function normalizeHskSheetLevel(raw) {
    const s = String(raw || "").trim().toUpperCase().replace("–", "-").replace(/\s+/g, "");
    if (/^HSK[1-6]$/.test(s)) return "HSK " + s.slice(3);
    if (/^[1-6]$/.test(s)) return "HSK " + s;
    if (s === "HSK7-9" || s === "7-9" || s === "7" || s === "8" || s === "9") return "HSK 7-9";
    return "";
  }

  document.getElementById("input-import-vocab-excel").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !currentUser || typeof window.XLSX === "undefined") return;

    try {
      const wb = await readSpreadsheetWorkbook(file);
      const VALID_LEVELS = new Set(["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7-9"]);
      const toUpsert = [];

      for (const sheetName of wb.SheetNames) {
        const sheetDefaultLevel = normalizeHskSheetLevel(sheetName) || "HSK 1";
        const rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "" });

        for (const r of rawRows) {
          const hanzi = String(r["Từ mới"] ?? r.hanzi ?? r["Chữ Hán"] ?? r.zh ?? "").trim();
          const pinyin = String(r["Phiên âm"] ?? r.pinyin ?? r["Pinyin"] ?? "").trim();
          const pos = String(r["Từ loại"] ?? r.pos ?? "").trim();
          const meaning_vi = String(r["Giải thích"] ?? r.meaning_vi ?? r["Nghĩa tiếng Việt"] ?? "").trim();
          const example_zh = String(r["Ví dụ (chữ Hán)"] ?? r["Ví dụ (chữ hán)"] ?? r.example_zh ?? r["Ví dụ"] ?? "").trim() || null;
          const example_pinyin = String(r["Phiên âm ví dụ"] ?? r["Phiên âm 2"] ?? r.example_pinyin ?? r["Pinyin ví dụ"] ?? "").trim() || null;
          const example_vi = String(r["Dịch ví dụ"] ?? r["Dịch"] ?? r.example_vi ?? "").trim() || null;
          const rawLvl = r.level ?? r["Cấp độ"] ?? sheetDefaultLevel;
          const lvl = normalizeHskSheetLevel(rawLvl) || sheetDefaultLevel;

          if (!hanzi || !pinyin || !meaning_vi || !VALID_LEVELS.has(lvl)) continue;
          toUpsert.push({
            hanzi,
            pinyin,
            pos,
            meaning_vi,
            example_zh,
            example_pinyin,
            example_vi,
            level: lvl,
            is_system: false,
            owner_id: currentUser.id
          });
        }
      }

      if (toUpsert.length === 0) {
        showToast("Không tìm thấy dòng hợp lệ. Hãy kiểm tra tên cột theo file mẫu.");
        return;
      }

      showToast(`Đang nạp ${toUpsert.length} từ vựng lên máy chủ...`);
      let done = 0;
      for (let i = 0; i < toUpsert.length; i += 200) {
        const chunk = toUpsert.slice(i, i + 200);
        const { error } = await sb.from("hsk3_vocabulary").upsert(chunk, { onConflict: "hanzi,level" });
        if (error) {
          showToast(`Lỗi tại dòng ${i + 1}: ` + error.message);
          break;
        }
        done += chunk.length;
      }
      if (done > 0) showToast(`Đã nhập thành công ${done} từ vựng HSK!`);
    } catch (err) {
      showToast("Lỗi đọc file Excel/CSV: " + (err.message || err));
    }
  });

  // ==================== HSK 3.0 GRAMMAR MANAGER ====================
  document.getElementById("btn-save-grammar").addEventListener("click", async () => {
    if (!currentUser) return;
    const level = document.getElementById("gm-level").value;
    const category = document.getElementById("gm-category").value.trim() || "Cấu trúc câu";
    const title = document.getElementById("gm-title").value.trim();
    const formula = document.getElementById("gm-formula").value.trim();
    const usage_vi = document.getElementById("gm-usage").value.trim();
    const example_zh = document.getElementById("gm-ex-zh").value.trim();
    const example_pinyin = document.getElementById("gm-ex-pinyin").value.trim();
    const example_vi = document.getElementById("gm-ex-vi").value.trim();
    const common_mistake = document.getElementById("gm-mistake").value.trim() || null;

    if (!title || !formula || !usage_vi || !example_zh || !example_pinyin || !example_vi) {
      showToast("Vui lòng nhập đầy đủ các trường bắt buộc (*).");
      return;
    }

    const { error } = await sb.from("hsk3_grammar").insert({
      level,
      category,
      title,
      formula,
      usage_vi,
      example_zh,
      example_pinyin,
      example_vi,
      common_mistake,
      is_system: false,
      owner_id: currentUser.id
    });

    if (error) {
      showToast("Lỗi lưu ngữ pháp: " + error.message);
      return;
    }

    ["gm-title", "gm-formula", "gm-usage", "gm-ex-zh", "gm-ex-pinyin", "gm-ex-vi", "gm-mistake"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    showToast("Đã lưu điểm ngữ pháp HSK 3.0 lên máy chủ!");
  });

  document.getElementById("btn-download-grammar-template").addEventListener("click", () => {
    const header = ["level", "category", "title", "formula", "usage_vi", "example_zh", "example_pinyin", "example_vi", "common_mistake"];
    const sample1 = [
      "HSK 3",
      "Cấu trúc câu đặc biệt (特殊句式)",
      "Câu chữ 把 (把字句)",
      "S + 把 + O + V + thành phần khác",
      "Nhấn mạnh tác động làm thay đổi vị trí hoặc trạng thái của tân ngữ xác định.",
      "请你把桌上的书递给我。",
      "Qǐng nǐ bǎ zhuō shàng de shū dì gěi wǒ.",
      "Làm ơn đưa quyển sách trên bàn cho tôi.",
      "Phủ định 没/不 phải đặt trước 把, không đặt sau 把."
    ];
    const csv =
      "\uFEFF" +
      [header, sample1]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mau-ngu-phap-hsk3.csv";
    a.click();
    showToast("Đã tải file mẫu Ngữ pháp HSK 3.0.");
  });

  document.getElementById("input-import-grammar-excel").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !currentUser || typeof window.XLSX === "undefined") return;

    try {
      const wb = await readSpreadsheetWorkbook(file);
      const rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      const VALID_LEVELS = new Set(["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7-9"]);
      const toInsert = [];

      for (const r of rawRows) {
        let lvl = String(r.level ?? r["Cấp độ"] ?? "HSK 1").trim().replace("–", "-");
        if (/^[1-6]$/.test(lvl)) lvl = "HSK " + lvl;
        if (lvl === "7-9" || lvl === "7" || lvl === "8" || lvl === "9") lvl = "HSK 7-9";

        const category = String(r.category ?? r["Nhóm ngữ pháp"] ?? "Cấu trúc câu").trim() || "Cấu trúc câu";
        const title = String(r.title ?? r["Tên điểm ngữ pháp"] ?? "").trim();
        const formula = String(r.formula ?? r["Công thức"] ?? "").trim();
        const usage_vi = String(r.usage_vi ?? r["Cách dùng"] ?? "").trim();
        const example_zh = String(r.example_zh ?? r["Ví dụ"] ?? "").trim();
        const example_pinyin = String(r.example_pinyin ?? r["Pinyin ví dụ"] ?? "").trim();
        const example_vi = String(r.example_vi ?? r["Dịch ví dụ"] ?? "").trim();
        const common_mistake = String(r.common_mistake ?? r["Lưu ý"] ?? "").trim() || null;

        if (!VALID_LEVELS.has(lvl) || !title || !formula || !usage_vi || !example_zh) continue;
        toInsert.push({
          level: lvl,
          category,
          title,
          formula,
          usage_vi,
          example_zh,
          example_pinyin: example_pinyin || "",
          example_vi: example_vi || "",
          common_mistake,
          is_system: false,
          owner_id: currentUser.id
        });
      }

      if (toInsert.length === 0) {
        showToast("Không có dòng hợp lệ nào. Hãy kiểm tra tên cột theo file mẫu.");
        return;
      }

      showToast(`Đang nạp ${toInsert.length} điểm ngữ pháp lên máy chủ...`);
      let done = 0;
      for (let i = 0; i < toInsert.length; i += 100) {
        const chunk = toInsert.slice(i, i + 100);
        const { error } = await sb.from("hsk3_grammar").insert(chunk);
        if (error) {
          showToast(`Lỗi tại dòng ${i + 1}: ` + error.message);
          break;
        }
        done += chunk.length;
      }
      if (done > 0) showToast(`Đã nhập thành công ${done} điểm ngữ pháp HSK 3.0!`);
    } catch (err) {
      showToast("Lỗi đọc file Excel/CSV: " + (err.message || err));
    }
  });

  // ==================== HSK 3.0 HANZI MANAGER ====================
  document.getElementById("btn-save-hanzi").addEventListener("click", async () => {
    if (!currentUser) return;
    const rawChar = document.getElementById("hm-char").value.trim();
    const match = rawChar.match(/[\u4e00-\u9fff]/);
    const char = match ? match[0] : "";
    const pinyin = document.getElementById("hm-pinyin").value.trim();
    const han_viet = document.getElementById("hm-hanviet").value.trim();
    const level = document.getElementById("hm-level").value;
    const radical = document.getElementById("hm-radical").value.trim();
    const stroke_count = Math.max(1, parseInt(document.getElementById("hm-strokes").value, 10) || 1);
    const meaning_vi = document.getElementById("hm-meaning").value.trim();
    const structure = document.getElementById("hm-structure").value.trim();
    const words = document.getElementById("hm-words").value.trim() || null;

    if (!char || !pinyin || !meaning_vi) {
      showToast("Vui lòng nhập ít nhất 1 Chữ Hán, Pinyin và Nghĩa tiếng Việt.");
      return;
    }

    const { error } = await sb.from("hsk3_hanzi").upsert(
      {
        char,
        pinyin,
        han_viet,
        level,
        radical,
        stroke_count,
        meaning_vi,
        structure,
        words,
        is_system: false,
        owner_id: currentUser.id
      },
      { onConflict: "char" }
    );

    if (error) {
      showToast("Lỗi lưu chữ Hán: " + error.message);
      return;
    }

    ["hm-char", "hm-pinyin", "hm-hanviet", "hm-radical", "hm-meaning", "hm-structure", "hm-words"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    showToast("Đã lưu chữ Hán lên máy chủ!");
  });

  document.getElementById("btn-download-hanzi-template").addEventListener("click", () => {
    const header = ["char", "pinyin", "han_viet", "meaning_vi", "radical", "stroke_count", "structure", "words", "level"];
    const sample1 = [
      "休",
      "xiū",
      "Hưu",
      "Nghỉ ngơi, dừng lại",
      "亻 (Nhân đứng)",
      6,
      "Trái – Phải (左右结构): 亻 (người) + 木 (cây) → người tựa gốc cây nghỉ ngơi.",
      "休息 (nghỉ ngơi), 休假 (nghỉ phép)",
      "HSK 1"
    ];
    const csv =
      "\uFEFF" +
      [header, sample1]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mau-chu-han-hsk3.csv";
    a.click();
    showToast("Đã tải file mẫu Chữ Hán HSK 3.0.");
  });

  document.getElementById("input-import-hanzi-excel").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !currentUser || typeof window.XLSX === "undefined") return;

    try {
      const wb = await readSpreadsheetWorkbook(file);
      const rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      const VALID_LEVELS = new Set(["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7-9"]);
      const toUpsert = [];

      for (const r of rawRows) {
        const rawC = String(r.char ?? r["Chữ Hán"] ?? r.hanzi ?? "").trim();
        const m = rawC.match(/[\u4e00-\u9fff]/);
        const char = m ? m[0] : "";
        const pinyin = String(r.pinyin ?? r["Pinyin"] ?? "").trim();
        const han_viet = String(r.han_viet ?? r["Âm Hán Việt"] ?? "").trim();
        const meaning_vi = String(r.meaning_vi ?? r["Nghĩa tiếng Việt"] ?? "").trim();
        const radical = String(r.radical ?? r["Bộ thủ"] ?? "").trim();
        const stroke_count = Math.max(1, parseInt(r.stroke_count ?? r["Số nét"] ?? 1, 10) || 1);
        const structure = String(r.structure ?? r["Cấu tạo chữ"] ?? "").trim();
        const words = String(r.words ?? r["Từ ghép"] ?? "").trim() || null;
        let lvl = String(r.level ?? r["Cấp độ"] ?? "HSK 1").trim().replace("–", "-");
        if (/^[1-6]$/.test(lvl)) lvl = "HSK " + lvl;
        if (lvl === "7-9" || lvl === "7" || lvl === "8" || lvl === "9") lvl = "HSK 7-9";

        if (!char || !pinyin || !meaning_vi || !VALID_LEVELS.has(lvl)) continue;
        toUpsert.push({
          char,
          pinyin,
          han_viet,
          meaning_vi,
          radical,
          stroke_count,
          structure,
          words,
          level: lvl,
          is_system: false,
          owner_id: currentUser.id
        });
      }

      if (toUpsert.length === 0) {
        showToast("Không có dòng hợp lệ nào. Hãy kiểm tra tên cột theo file mẫu.");
        return;
      }

      showToast(`Đang nạp ${toUpsert.length} chữ Hán lên máy chủ...`);
      let done = 0;
      for (let i = 0; i < toUpsert.length; i += 200) {
        const chunk = toUpsert.slice(i, i + 200);
        const { error } = await sb.from("hsk3_hanzi").upsert(chunk, { onConflict: "char" });
        if (error) {
          showToast(`Lỗi tại dòng ${i + 1}: ` + error.message);
          break;
        }
        done += chunk.length;
      }
      if (done > 0) showToast(`Đã nhập thành công ${done} chữ Hán HSK 3.0!`);
    } catch (err) {
      showToast("Lỗi đọc file Excel/CSV: " + (err.message || err));
    }
  });

  // ==================== PANDA BUBBLE MANAGER ====================
  function setAnimStatus(text, tone = "muted") {
    const el = document.getElementById("anim-settings-status");
    if (!el) return;
    el.textContent = text;
    if (tone === "warn") el.style.color = "#b45309";
    else if (tone === "ok") el.style.color = "#1f7a4c";
    else if (tone === "err") el.style.color = "var(--primary)";
    else el.style.color = "";
  }

  function markAnimDirty() {
    setAnimStatus("⚠️ Có thay đổi chưa lưu — hãy bấm nút Lưu bên trái.", "warn");
  }

  async function loadPandaIntervalAdmin() {
    if (!currentUser) return;
    const { data, error } = await sb
      .from("app_settings")
      .select("key, value")
      .in("key", ["mascot_interval_sec", "shimeji_rest_min", "mascot_enabled", "shimeji_enabled"]);
    if (!error && data) {
      data.forEach((row) => {
        if (row.key === "mascot_interval_sec") {
          const inp = document.getElementById("panda-interval-sec");
          if (inp) inp.value = row.value;
        } else if (row.key === "shimeji_rest_min") {
          const rInp = document.getElementById("shimeji-rest-min");
          if (rInp) rInp.value = row.value;
        } else if (row.key === "mascot_enabled") {
          const chk = document.getElementById("toggle-global-mascot");
          if (chk) chk.checked = row.value !== "off";
        } else if (row.key === "shimeji_enabled") {
          const chk = document.getElementById("toggle-global-shimeji");
          if (chk) chk.checked = row.value !== "off";
        }
      });
      setAnimStatus("Đã tải trạng thái hiện tại từ máy chủ.", "muted");
    }
  }

  ["toggle-global-mascot", "toggle-global-shimeji", "panda-interval-sec", "shimeji-rest-min"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", markAnimDirty);
  });

  document.querySelectorAll("[data-interval-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = document.getElementById("panda-interval-sec");
      if (inp) inp.value = btn.dataset.intervalPreset;
      markAnimDirty();
    });
  });

  document.querySelectorAll("[data-rest-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = document.getElementById("shimeji-rest-min");
      if (inp) inp.value = btn.dataset.restPreset;
      markAnimDirty();
    });
  });

  const btnSaveAnimSettings = document.getElementById("btn-save-anim-settings");
  if (btnSaveAnimSettings) {
    btnSaveAnimSettings.addEventListener("click", async () => {
      if (!currentUser) return;
      const mascotOn = Boolean(document.getElementById("toggle-global-mascot")?.checked);
      const shimejiOn = Boolean(document.getElementById("toggle-global-shimeji")?.checked);
      const sec = parseInt(document.getElementById("panda-interval-sec")?.value, 10);
      const mins = parseInt(document.getElementById("shimeji-rest-min")?.value, 10);

      if (!Number.isFinite(sec) || sec < 5 || sec > 300) {
        setAnimStatus("Thời gian nghỉ nhân vật chạy phải từ 5 đến 300 giây.", "err");
        return showToast("Vui lòng nhập thời gian từ 5 đến 300 giây.");
      }
      if (!Number.isFinite(mins) || mins < 0 || mins > 60) {
        setAnimStatus("Thời gian Shimeji nghỉ phải từ 0 đến 60 phút.", "err");
        return showToast("Vui lòng nhập thời gian nghỉ từ 0 đến 60 phút.");
      }

      btnSaveAnimSettings.disabled = true;
      btnSaveAnimSettings.textContent = "Đang lưu...";
      setAnimStatus("Đang ghi cài đặt lên máy chủ...", "muted");

      const nowIso = new Date().toISOString();
      const payload = [
        { key: "mascot_enabled", value: mascotOn ? "on" : "off", updated_at: nowIso },
        { key: "shimeji_enabled", value: shimejiOn ? "on" : "off", updated_at: nowIso },
        { key: "mascot_interval_sec", value: String(sec), updated_at: nowIso },
        { key: "shimeji_rest_min", value: String(mins), updated_at: nowIso }
      ];

      const { error } = await sb.from("app_settings").upsert(payload, { onConflict: "key" });

      btnSaveAnimSettings.disabled = false;
      btnSaveAnimSettings.textContent = "💾 Lưu tất cả cài đặt hoạt ảnh";

      if (error) {
        setAnimStatus("Lỗi lưu: " + error.message, "err");
        showToast("Lỗi lưu cài đặt hoạt ảnh: " + error.message);
        return;
      }

      const timeStr = new Date().toLocaleTimeString("vi-VN");
      setAnimStatus(`✓ Đã lưu thành công lên máy chủ lúc ${timeStr}`, "ok");
      showToast("Đã lưu tất cả cài đặt hoạt ảnh toàn trang!");
      if (window.hskReloadPandaSettings) window.hskReloadPandaSettings();
      if (window.hskReloadShimejiSettings) window.hskReloadShimejiSettings();
    });
  }

  async function loadPandaMessagesAdmin() {
    if (!currentUser) return;
    loadPandaIntervalAdmin();
    const { data, error } = await sb
      .from("panda_messages")
      .select("id, text, is_active, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      showToast("Lỗi tải câu thoại gấu trúc: " + error.message);
      return;
    }

    const listEl = document.getElementById("panda-msg-list");
    const rows = data || [];
    if (rows.length === 0) {
      listEl.innerHTML = `<p class="muted">Chưa có câu thoại nào. Hãy thêm câu cổ vũ đầu tiên ở ô trên!</p>`;
      return;
    }

    listEl.innerHTML = rows
      .map(
        (r) => `
        <div class="history-row" style="align-items:center;">
          <input type="text" class="input input-sm zh" data-panda-input="${escapeHTML(r.id)}" value="${escapeHTML(r.text)}" maxlength="200" style="flex:1; min-width:220px;" />
          <div class="actions-row">
            <button class="btn btn-primary btn-sm" data-panda-save="${escapeHTML(r.id)}">Lưu</button>
            <button class="btn btn-ghost btn-sm" data-panda-del="${escapeHTML(r.id)}" style="color:var(--primary);">Xóa</button>
          </div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-panda-save]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.pandaSave;
        const inp = listEl.querySelector(`[data-panda-input="${id}"]`);
        const newText = (inp ? inp.value : "").trim();
        if (!newText) return showToast("Nội dung không được để trống.");
        const { error: uErr } = await sb.from("panda_messages").update({ text: newText }).eq("id", id);
        if (uErr) return showToast("Lỗi cập nhật: " + uErr.message);
        showToast("Đã lưu câu thoại gấu trúc!");
        if (window.hskReloadPandaMessages) window.hskReloadPandaMessages();
      });
    });

    listEl.querySelectorAll("[data-panda-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Xóa câu thoại này?")) return;
        const { error: dErr } = await sb.from("panda_messages").delete().eq("id", btn.dataset.pandaDel);
        if (dErr) return showToast("Lỗi xóa: " + dErr.message);
        showToast("Đã xóa câu thoại.");
        loadPandaMessagesAdmin();
        if (window.hskReloadPandaMessages) window.hskReloadPandaMessages();
      });
    });
  }

  document.getElementById("btn-add-panda-msg").addEventListener("click", async () => {
    if (!currentUser) return;
    const inp = document.getElementById("panda-new-text");
    const text = inp.value.trim();
    if (!text) return showToast("Vui lòng nhập nội dung câu cổ vũ.");
    const { error } = await sb.from("panda_messages").insert({ text, is_active: true });
    if (error) return showToast("Lỗi thêm câu thoại: " + error.message);
    inp.value = "";
    showToast("Đã thêm câu thoại mới cho gấu trúc!");
    loadPandaMessagesAdmin();
    if (window.hskReloadPandaMessages) window.hskReloadPandaMessages();
  });

  document.getElementById("btn-refresh-panda").addEventListener("click", loadPandaMessagesAdmin);

  // ==================== TEACHER ACCOUNT MANAGER ====================
  const btnChangeEmail = document.getElementById("btn-change-email");
  if (btnChangeEmail) {
    btnChangeEmail.addEventListener("click", async () => {
      if (!currentUser) return;
      const newEmail = document.getElementById("acc-new-email").value.trim();
      if (!newEmail || !newEmail.includes("@")) {
        showToast("Vui lòng nhập địa chỉ Email hợp lệ.");
        return;
      }
      if (newEmail.toLowerCase() === (currentUser.email || "").toLowerCase()) {
        showToast("Email mới đang trùng với Email hiện tại.");
        return;
      }
      const { error } = await sb.auth.updateUser({ email: newEmail });
      if (error) {
        showToast("Lỗi đổi Email: " + error.message);
        return;
      }
      document.getElementById("acc-new-email").value = "";
      showToast("Đã gửi thư xác nhận đổi Email! Vui lòng kiểm tra hộp thư để hoàn tất.");
    });
  }

  const btnChangePass = document.getElementById("btn-change-password");
  if (btnChangePass) {
    btnChangePass.addEventListener("click", async () => {
      if (!currentUser) return;
      const p1 = document.getElementById("acc-new-pass").value;
      const p2 = document.getElementById("acc-confirm-pass").value;
      if (p1.length < 6) {
        showToast("Mật khẩu mới phải có tối thiểu 6 ký tự.");
        return;
      }
      if (p1 !== p2) {
        showToast("Mật khẩu nhập lại không khớp.");
        return;
      }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) {
        showToast("Lỗi đổi mật khẩu: " + error.message);
        return;
      }
      document.getElementById("acc-new-pass").value = "";
      document.getElementById("acc-confirm-pass").value = "";
      showToast("Đã đổi mật khẩu thành công!");
    });
  }

  // Init session check
  sb.auth.getSession().then(({ data }) => {
    setSignedInUI(data.session?.user || null);
  });
})();
