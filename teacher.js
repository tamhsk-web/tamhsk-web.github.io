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

  // ==================== AUTH ====================
  function setSignedInUI(user) {
    currentUser = user;
    const isAuth = Boolean(user);

    document.getElementById("auth-section").classList.toggle("hidden", isAuth);
    document.getElementById("tab-builder").classList.toggle("hidden", !isAuth);
    document.getElementById("tab-exams").classList.toggle("hidden", !isAuth);
    document.getElementById("btn-logout").classList.toggle("hidden", !isAuth);

    if (isAuth) {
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
    setSignedInUI(data.user);
    showToast("Đăng nhập thành công!");
  });

  document.getElementById("btn-signup").addEventListener("click", async () => {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const msg = document.getElementById("auth-msg");
    if (!email || password.length < 6) {
      msg.textContent = "Vui lòng nhập Email hợp lệ và Mật khẩu tối thiểu 6 ký tự.";
      return;
    }
    msg.textContent = "Đang đăng ký tài khoản...";
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) {
      msg.textContent = "Đăng ký thất bại: " + error.message;
      return;
    }
    if (data.session) {
      msg.textContent = "";
      setSignedInUI(data.user);
      showToast("Đăng ký và đăng nhập thành công!");
    } else {
      msg.textContent = "Đăng ký thành công! Vui lòng mở hộp thư Email để bấm link xác nhận, sau đó quay lại đăng nhập.";
    }
  });

  document.getElementById("btn-logout").addEventListener("click", async () => {
    await sb.auth.signOut();
    setSignedInUI(null);
    showToast("Đã đăng xuất.");
  });

  // Tabs
  function switchTab(tab) {
    document.querySelectorAll(".nav-btn[data-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${tab}`);
    });
    if (tab === "exams") loadMyExams();
  }

  document.querySelectorAll(".nav-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ==================== QUESTION BANK ====================
  async function loadQuestionBank() {
    const { data, error } = await sb
      .from("questions")
      .select("id, code, is_system, level, skill, passage, prompt, zh, pinyin, options, answer, explain")
      .order("is_system", { ascending: true })
      .order("level", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      showToast("Lỗi tải ngân hàng câu hỏi: " + error.message);
      return;
    }
    allQuestions = data || [];
    document.getElementById("bank-count").textContent = allQuestions.length;
    renderTeacherBank();
  }

  function renderTeacherBank() {
    const level = document.getElementById("bank-filter-level").value;
    const skill = document.getElementById("bank-filter-skill").value;
    const qText = document.getElementById("bank-search").value.trim().toLowerCase();

    let list = allQuestions;
    if (level !== "all") list = list.filter((q) => String(q.level) === level);
    if (skill !== "all") list = list.filter((q) => q.skill === skill);
    if (qText) {
      list = list.filter((q) =>
        `${q.zh || ""} ${q.pinyin || ""} ${q.prompt} ${q.passage || ""} ${(q.options || []).join(" ")}`
          .toLowerCase()
          .includes(qText)
      );
    }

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
  document.getElementById("bank-filter-skill").addEventListener("change", renderTeacherBank);
  document.getElementById("bank-search").addEventListener("input", renderTeacherBank);

  document.getElementById("btn-auto-pick").addEventListener("click", () => {
    const level = document.getElementById("bank-filter-level").value;
    const skill = document.getElementById("bank-filter-skill").value;
    let pool = [...allQuestions];
    if (level !== "all") pool = pool.filter((q) => String(q.level) === level);
    if (skill !== "all") pool = pool.filter((q) => q.skill === skill);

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
      .select("id, slug, title, time_limit_min, is_active, created_at, submissions(count)")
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

    const baseDir = window.location.href.replace(/teacher\.html.*$/, "");

    container.innerHTML = data
      .map((ex) => {
        const subCount = ex.submissions?.[0]?.count ?? 0;
        const shareUrl = `${baseDir}?exam=${ex.slug}`;
        return `
          <div class="history-row">
            <div>
              <strong>${escapeHTML(ex.title)}</strong>
              <div class="muted">
                Mã đề: <code>${escapeHTML(ex.slug)}</code> •
                ${subCount} lượt nộp •
                ${ex.is_active ? `<span style="color:var(--green); font-weight:600;">Đang mở</span>` : `<span style="color:var(--primary); font-weight:600;">Đã khóa</span>`}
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
    const { data, error } = await sb
      .from("submissions")
      .select("id, student_name, student_class, correct_count, total_count, score_pct, duration_sec, submitted_at")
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
      tbody.innerHTML = `<tr><td colspan="7" class="muted" style="text-align:center; padding:18px;">Chưa có học viên nào nộp bài.</td></tr>`;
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
            </tr>
          `;
        })
        .join("");
    }

    document.getElementById("gradebook-card").classList.remove("hidden");
    document.getElementById("gradebook-card").scrollIntoView({ behavior: "smooth" });
  }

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

  // Init session check
  sb.auth.getSession().then(({ data }) => {
    setSignedInUI(data.session?.user || null);
  });
})();
