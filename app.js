(() => {
  const STORAGE_CUSTOM_Q = "hsk_studio_custom_questions_v1";
  const STORAGE_HISTORY = "hsk_studio_history_v1";

  const SKILL_LABELS = {
    vocab: "Từ vựng",
    fill: "Điền từ",
    grammar: "Ngữ pháp",
    reading: "Đọc hiểu"
  };

  const LETTERS = ["A", "B", "C", "D"];

  // State
  let customQuestions = loadJSON(STORAGE_CUSTOM_Q, []);
  let selectedIds = [];
  let activeQuiz = null; // { title, note, timeMin, pinyinMode, studentName, questions, answers, submitted, startedAt }
  let timerInterval = null;
  let remainingSeconds = 0;

  // Helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast("Không thể lưu vào bộ nhớ trình duyệt.");
    }
  }

  function getAllQuestions() {
    return [...window.DEFAULT_HSK_QUESTIONS, ...customQuestions];
  }

  function escapeHTML(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  // UTF-8 safe Base64 for shareable URL hash
  function encodePayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodePayload(str) {
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  // Text-to-Speech (zh-CN)
  function speakChinese(text) {
    if (!("speechSynthesis" in window)) {
      showToast("Trình duyệt này không hỗ trợ phát âm tự động.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  }
  window.speakChinese = speakChinese;

  // Navigation
  function switchTab(tabName) {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${tabName}`);
    });
    if (tabName === "teacher") renderTeacherBank();
    if (tabName === "history") renderHistory();
  }

  window.goHome = function () {
    switchTab("student");
  };

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ==================== STUDENT PRACTICE & QUIZ ====================
  function updateBankPill() {
    document.getElementById("bank-total-pill").textContent = `${getAllQuestions().length} câu hỏi`;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  document.getElementById("btn-start-practice").addEventListener("click", () => {
    const level = document.getElementById("filter-level").value;
    const skill = document.getElementById("filter-skill").value;
    const count = parseInt(document.getElementById("filter-count").value, 10);
    const timeMin = parseInt(document.getElementById("filter-time").value, 10);
    const showPinyin = document.getElementById("toggle-pinyin-setup").checked;
    const studentName = document.getElementById("practice-student-name").value.trim() || "Học viên";

    let pool = getAllQuestions();
    if (level !== "all") pool = pool.filter((q) => String(q.level) === level);
    if (skill !== "all") pool = pool.filter((q) => q.skill === skill);

    if (pool.length === 0) {
      showToast("Không tìm thấy câu hỏi phù hợp bộ lọc này.");
      return;
    }

    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
    const levelLabel = level === "all" ? "HSK 1–4" : `HSK ${level}`;
    const skillLabel = skill === "all" ? "Tổng hợp" : SKILL_LABELS[skill];

    startQuiz({
      title: `Luyện tập ${levelLabel} — ${skillLabel}`,
      note: "",
      timeMin,
      pinyinMode: showPinyin ? "allow" : "allow-off",
      studentName,
      questions: picked
    });
  });

  function startQuiz(config) {
    clearInterval(timerInterval);
    activeQuiz = {
      ...config,
      answers: {},
      submitted: false,
      startedAt: Date.now()
    };

    document.getElementById("practice-setup").classList.add("hidden");
    document.getElementById("shared-exam-banner").classList.add("hidden");
    document.getElementById("quiz-panel").classList.remove("hidden");
    document.getElementById("result-summary").classList.add("hidden");
    document.getElementById("quiz-bottom-submit").classList.remove("hidden");
    document.getElementById("btn-submit-quiz").classList.remove("hidden");

    document.getElementById("quiz-title-display").textContent = activeQuiz.title;

    // Pinyin toggle handling
    const liveWrap = document.getElementById("live-pinyin-wrap");
    const liveCheck = document.getElementById("toggle-pinyin-live");
    if (activeQuiz.pinyinMode === "off") {
      liveCheck.checked = false;
      liveWrap.classList.add("hidden");
    } else if (activeQuiz.pinyinMode === "on") {
      liveCheck.checked = true;
      liveWrap.classList.add("hidden");
    } else {
      liveWrap.classList.remove("hidden");
      liveCheck.checked = activeQuiz.pinyinMode !== "allow-off";
    }

    // Timer
    const timerEl = document.getElementById("quiz-timer");
    if (activeQuiz.timeMin > 0) {
      remainingSeconds = activeQuiz.timeMin * 60;
      timerEl.classList.remove("hidden");
      updateTimerDisplay();
      timerInterval = setInterval(() => {
        remainingSeconds--;
        updateTimerDisplay();
        if (remainingSeconds <= 0) {
          clearInterval(timerInterval);
          showToast("Hết giờ làm bài! Hệ thống tự động nộp bài.");
          submitQuiz();
        }
      }, 1000);
    } else {
      timerEl.classList.add("hidden");
    }

    renderQuizQuestions("all");
    updateProgressText();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateTimerDisplay() {
    const mins = Math.floor(Math.max(0, remainingSeconds) / 60);
    const secs = Math.max(0, remainingSeconds) % 60;
    document.getElementById("quiz-timer").textContent =
      `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateProgressText() {
    if (!activeQuiz) return;
    const answered = Object.keys(activeQuiz.answers).length;
    document.getElementById("quiz-progress-text").textContent =
      `Đã chọn ${answered}/${activeQuiz.questions.length}`;
  }

  function renderQuizQuestions(reviewFilter = "all") {
    const container = document.getElementById("quiz-questions-list");
    const showPinyin = document.getElementById("toggle-pinyin-live").checked;

    const items = activeQuiz.questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => {
        if (!activeQuiz.submitted || reviewFilter === "all") return true;
        return activeQuiz.answers[idx] !== q.answer;
      });

    if (items.length === 0) {
      container.innerHTML = `<div class="card"><p class="muted">Tuyệt vời! Bạn không làm sai câu nào.</p></div>`;
      return;
    }

    container.innerHTML = items
      .map(({ q, idx }) => {
        const chosen = activeQuiz.answers[idx];
        const speakText = (q.passage ? q.passage + "。" : "") + (q.zh || "");
        const hasChinese = /[\u4e00-\u9fff]/.test(speakText);

        const optionsHTML = q.options
          .map((opt, optIdx) => {
            let cls = "option-btn";
            if (!activeQuiz.submitted) {
              if (chosen === optIdx) cls += " selected";
            } else {
              if (optIdx === q.answer) cls += " correct";
              else if (chosen === optIdx && chosen !== q.answer) cls += " wrong";
            }
            return `
              <button class="${cls}" data-qidx="${idx}" data-optidx="${optIdx}" ${activeQuiz.submitted ? "disabled" : ""}>
                <span class="opt-letter">${LETTERS[optIdx]}</span>
                <span class="zh">${escapeHTML(opt)}</span>
              </button>
            `;
          })
          .join("");

        const explainHTML = activeQuiz.submitted
          ? `<div class="q-explain">
               <strong>Đáp án đúng: ${LETTERS[q.answer]}</strong> — ${escapeHTML(q.explain || "")}
             </div>`
          : "";

        return `
          <article class="q-card">
            <div class="q-header">
              <div class="q-tags">
                <span class="q-num">Câu ${idx + 1}</span>
                <span class="badge badge-red">HSK ${q.level}</span>
                <span class="badge badge-gray">${SKILL_LABELS[q.skill] || q.skill}</span>
              </div>
              ${
                hasChinese
                  ? `<button class="btn-speak" type="button" data-speak="${escapeHTML(speakText)}">🔊 Nghe phát âm</button>`
                  : ""
              }
            </div>
            ${q.passage ? `<div class="q-passage zh">${escapeHTML(q.passage)}</div>` : ""}
            ${q.prompt ? `<div class="q-prompt">${escapeHTML(q.prompt)}</div>` : ""}
            ${q.zh ? `<div class="q-zh zh">${escapeHTML(q.zh)}</div>` : ""}
            ${q.pinyin ? `<div class="q-pinyin ${showPinyin ? "" : "hidden"}">${escapeHTML(q.pinyin)}</div>` : ""}
            <div class="options-grid">${optionsHTML}</div>
            ${explainHTML}
          </article>
        `;
      })
      .join("");

    // Bind events
    container.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeQuiz.submitted) return;
        const qIdx = parseInt(btn.dataset.qidx, 10);
        const optIdx = parseInt(btn.dataset.optidx, 10);
        activeQuiz.answers[qIdx] = optIdx;
        renderQuizQuestions("all");
        updateProgressText();
      });
    });

    container.querySelectorAll(".btn-speak").forEach((btn) => {
      btn.addEventListener("click", () => speakChinese(btn.dataset.speak));
    });
  }

  document.getElementById("toggle-pinyin-live").addEventListener("change", (e) => {
    const show = e.target.checked;
    document.querySelectorAll("#quiz-questions-list .q-pinyin").forEach((el) => {
      el.classList.toggle("hidden", !show);
    });
  });

  function submitQuiz() {
    if (!activeQuiz || activeQuiz.submitted) return;
    clearInterval(timerInterval);
    activeQuiz.submitted = true;

    const total = activeQuiz.questions.length;
    let correct = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (activeQuiz.answers[idx] === q.answer) correct++;
    });

    const pct = Math.round((correct / total) * 100);
    const elapsedSec = Math.max(1, Math.round((Date.now() - activeQuiz.startedAt) / 1000));
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;

    let grade = "Cần cố gắng";
    let gradeCls = "badge badge-amber";
    if (pct >= 85) {
      grade = "Xuất sắc";
      gradeCls = "badge badge-green";
    } else if (pct >= 65) {
      grade = "Khá tốt";
      gradeCls = "badge badge-green";
    } else if (pct >= 50) {
      grade = "Đạt yêu cầu";
      gradeCls = "badge badge-amber";
    } else {
      gradeCls = "badge badge-red";
    }

    const badgeEl = document.getElementById("result-grade-badge");
    badgeEl.textContent = grade;
    badgeEl.className = gradeCls;

    document.getElementById("result-headline").textContent = `Kết quả: ${correct} / ${total} câu đúng`;
    document.getElementById("result-meta").textContent =
      `Học viên: ${activeQuiz.studentName} • Thời gian: ${mins} phút ${secs} giây`;
    document.getElementById("result-score-pct").textContent = `${pct}%`;

    document.getElementById("result-summary").classList.remove("hidden");
    document.getElementById("quiz-bottom-submit").classList.add("hidden");
    document.getElementById("btn-submit-quiz").classList.add("hidden");

    // Save to history
    const history = loadJSON(STORAGE_HISTORY, []);
    history.unshift({
      date: new Date().toLocaleString("vi-VN"),
      title: activeQuiz.title,
      studentName: activeQuiz.studentName,
      correct,
      total,
      pct
    });
    saveJSON(STORAGE_HISTORY, history.slice(0, 50));

    renderQuizQuestions("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.getElementById("btn-submit-quiz").addEventListener("click", submitQuiz);
  document.getElementById("btn-submit-quiz-bottom").addEventListener("click", submitQuiz);

  document.getElementById("btn-exit-quiz").addEventListener("click", exitQuiz);
  document.getElementById("btn-new-quiz").addEventListener("click", exitQuiz);

  function exitQuiz() {
    clearInterval(timerInterval);
    activeQuiz = null;
    document.getElementById("quiz-panel").classList.add("hidden");
    document.getElementById("practice-setup").classList.remove("hidden");
    if (window.location.hash.startsWith("#exam=")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  document.getElementById("btn-retry-quiz").addEventListener("click", () => {
    if (!activeQuiz) return;
    startQuiz({
      title: activeQuiz.title,
      note: activeQuiz.note,
      timeMin: activeQuiz.timeMin,
      pinyinMode: activeQuiz.pinyinMode,
      studentName: activeQuiz.studentName,
      questions: activeQuiz.questions
    });
  });

  document.getElementById("btn-filter-all-review").addEventListener("click", () => renderQuizQuestions("all"));
  document.getElementById("btn-filter-wrong-review").addEventListener("click", () => renderQuizQuestions("wrong"));

  // ==================== TEACHER VIEW ====================
  function renderTeacherBank() {
    const level = document.getElementById("bank-filter-level").value;
    const skill = document.getElementById("bank-filter-skill").value;
    const qText = document.getElementById("bank-search").value.trim().toLowerCase();

    let list = getAllQuestions();
    if (level !== "all") list = list.filter((q) => String(q.level) === level);
    if (skill !== "all") list = list.filter((q) => q.skill === skill);
    if (qText) {
      list = list.filter((q) =>
        `${q.zh} ${q.pinyin} ${q.prompt} ${q.passage || ""} ${q.options.join(" ")}`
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
                ${q.isCustom ? `<span class="badge badge-amber">Tự soạn</span>` : ""}
              </div>
              <div class="bank-item-zh zh">${escapeHTML(q.zh || q.prompt)}</div>
              <div class="muted">${escapeHTML(q.prompt)} • Đáp án: <strong>${LETTERS[q.answer]}</strong></div>
            </div>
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

    renderSelectedSidebar();
  }

  function renderSelectedSidebar() {
    const allMap = new Map(getAllQuestions().map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => allMap.get(id)).filter(Boolean);

    document.getElementById("selected-count-pill").textContent = `${selectedQs.length} câu`;
    const listEl = document.getElementById("selected-questions-list");

    if (selectedQs.length === 0) {
      listEl.innerHTML = `<p class="muted empty-hint">Chưa có câu hỏi nào. Hãy tích chọn câu hỏi từ ngân hàng hoặc bấm "Chọn ngẫu nhiên".</p>`;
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
    let pool = getAllQuestions();
    if (level !== "all") pool = pool.filter((q) => String(q.level) === level);
    if (skill !== "all") pool = pool.filter((q) => q.skill === skill);

    const picked = shuffle(pool).slice(0, 10).map((q) => q.id);
    selectedIds = picked;
    renderTeacherBank();
    showToast(`Đã chọn ngẫu nhiên ${picked.length} câu hỏi.`);
  });

  document.getElementById("btn-clear-selected").addEventListener("click", () => {
    selectedIds = [];
    document.getElementById("share-link-box").classList.add("hidden");
    renderTeacherBank();
  });

  // Custom Question Creator
  document.getElementById("btn-open-custom-q").addEventListener("click", () => {
    document.getElementById("custom-q-card").classList.remove("hidden");
  });
  document.getElementById("btn-close-custom-q").addEventListener("click", () => {
    document.getElementById("custom-q-card").classList.add("hidden");
  });

  document.getElementById("btn-save-custom-q").addEventListener("click", () => {
    const level = parseInt(document.getElementById("cq-level").value, 10);
    const skill = document.getElementById("cq-skill").value;
    const passage = document.getElementById("cq-passage").value.trim();
    const prompt = document.getElementById("cq-prompt").value.trim();
    const zh = document.getElementById("cq-zh").value.trim();
    const pinyin = document.getElementById("cq-pinyin").value.trim();
    const options = [0, 1, 2, 3].map((i) => document.getElementById(`cq-opt-${i}`).value.trim());
    const answer = parseInt(document.getElementById("cq-answer").value, 10);
    const explain = document.getElementById("cq-explain").value.trim();

    if ((!prompt && !zh) || options.some((o) => !o)) {
      showToast("Vui lòng nhập nội dung câu hỏi và đủ 4 đáp án A, B, C, D.");
      return;
    }

    const newQ = {
      id: `custom-${Date.now()}`,
      level,
      skill,
      passage: passage || undefined,
      prompt: prompt || "Chọn đáp án đúng:",
      zh,
      pinyin,
      options,
      answer,
      explain: explain || "Đáp án do giáo viên thiết lập.",
      isCustom: true
    };

    customQuestions.unshift(newQ);
    saveJSON(STORAGE_CUSTOM_Q, customQuestions);
    selectedIds.push(newQ.id);

    // Reset form
    ["cq-passage", "cq-prompt", "cq-zh", "cq-pinyin", "cq-opt-0", "cq-opt-1", "cq-opt-2", "cq-opt-3", "cq-explain"].forEach(
      (id) => (document.getElementById(id).value = "")
    );
    document.getElementById("custom-q-card").classList.add("hidden");
    updateBankPill();
    renderTeacherBank();
    showToast("Đã thêm câu hỏi mới vào ngân hàng và đề thi!");
  });

  // Shareable Link Generation
  function getSelectedExamPayload() {
    const allMap = new Map(getAllQuestions().map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => allMap.get(id)).filter(Boolean);
    if (selectedQs.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 câu hỏi cho đề thi.");
      return null;
    }

    // Separate built-in IDs and custom full objects to keep URL compact
    const items = selectedQs.map((q) => (q.isCustom ? q : q.id));

    return {
      t: document.getElementById("exam-title").value.trim() || "Đề kiểm tra HSK",
      n: document.getElementById("exam-note").value.trim(),
      m: Math.max(0, parseInt(document.getElementById("exam-time").value, 10) || 0),
      p: document.getElementById("exam-pinyin").value,
      q: items
    };
  }

  document.getElementById("btn-generate-link").addEventListener("click", () => {
    const payload = getSelectedExamPayload();
    if (!payload) return;
    const encoded = encodePayload(payload);
    const baseUrl = window.location.href.split("#")[0];
    const url = `${baseUrl}#exam=${encoded}`;
    document.getElementById("share-link-input").value = url;
    document.getElementById("share-link-box").classList.remove("hidden");
    showToast("Đã tạo link đề thi! Bấm Sao chép để gửi học viên.");
  });

  document.getElementById("btn-copy-link").addEventListener("click", async () => {
    const input = document.getElementById("share-link-input");
    try {
      await navigator.clipboard.writeText(input.value);
      showToast("Đã sao chép link vào clipboard!");
    } catch {
      input.select();
      document.execCommand("copy");
      showToast("Đã sao chép link!");
    }
  });

  // Print Exam (Student / Answer Key)
  function printExam(includeAnswers) {
    const allMap = new Map(getAllQuestions().map((q) => [q.id, q]));
    const selectedQs = selectedIds.map((id) => allMap.get(id)).filter(Boolean);
    if (selectedQs.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 câu hỏi trước khi in.");
      return;
    }

    const title = document.getElementById("exam-title").value.trim() || "Đề kiểm tra HSK";
    const note = document.getElementById("exam-note").value.trim();
    const timeMin = parseInt(document.getElementById("exam-time").value, 10) || 0;
    const showPinyin = document.getElementById("exam-pinyin").value !== "off";

    const questionsHTML = selectedQs
      .map((q, i) => {
        return `
          <div class="print-q">
            <div><strong>Câu ${i + 1} (HSK ${q.level}):</strong> ${escapeHTML(q.prompt)}</div>
            ${q.passage ? `<div class="zh" style="margin:4px 0; padding:6px 8px; background:#f5f5f5;">${escapeHTML(q.passage)}</div>` : ""}
            ${q.zh ? `<div class="zh" style="font-size:16px; margin-top:2px;">${escapeHTML(q.zh)}</div>` : ""}
            ${showPinyin && q.pinyin ? `<div style="font-size:12px; color:#555;">${escapeHTML(q.pinyin)}</div>` : ""}
            <div class="print-opts">
              ${q.options.map((opt, idx) => `<div class="zh">${LETTERS[idx]}. ${escapeHTML(opt)}</div>`).join("")}
            </div>
          </div>
        `;
      })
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

  // Export / Import JSON
  document.getElementById("btn-export-json").addEventListener("click", () => {
    const data = JSON.stringify(customQuestions, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hsk-custom-questions.json";
    a.click();
    showToast(`Đã xuất ${customQuestions.length} câu hỏi tự soạn.`);
  });

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!Array.isArray(imported)) throw new Error("Invalid format");
        const valid = imported.filter((q) => q && Array.isArray(q.options) && q.options.length === 4);
        valid.forEach((q) => {
          q.id = q.id || `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          q.isCustom = true;
        });
        customQuestions = [...valid, ...customQuestions];
        saveJSON(STORAGE_CUSTOM_Q, customQuestions);
        updateBankPill();
        renderTeacherBank();
        showToast(`Đã nhập thành công ${valid.length} câu hỏi!`);
      } catch {
        showToast("File JSON không đúng định dạng câu hỏi.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  // ==================== HISTORY ====================
  function renderHistory() {
    const list = loadJSON(STORAGE_HISTORY, []);
    const container = document.getElementById("history-list");
    if (list.length === 0) {
      container.innerHTML = `<p class="muted">Chưa có lịch sử làm bài nào.</p>`;
      return;
    }
    container.innerHTML = list
      .map(
        (h) => `
        <div class="history-row">
          <div>
            <strong>${escapeHTML(h.title)}</strong>
            <div class="muted">${escapeHTML(h.studentName)} • ${escapeHTML(h.date)}</div>
          </div>
          <span class="badge ${h.pct >= 65 ? "badge-green" : "badge-amber"}">
            ${h.correct}/${h.total} (${h.pct}%)
          </span>
        </div>
      `
      )
      .join("");
  }

  document.getElementById("btn-clear-history").addEventListener("click", () => {
    saveJSON(STORAGE_HISTORY, []);
    renderHistory();
    showToast("Đã xóa lịch sử làm bài.");
  });

  // ==================== SHARED EXAM LINK HANDLER ====================
  function checkSharedExamHash() {
    const hash = window.location.hash;
    if (!hash.startsWith("#exam=")) return;

    try {
      const payload = decodePayload(hash.slice(6));
      const builtInMap = new Map(window.DEFAULT_HSK_QUESTIONS.map((q) => [q.id, q]));
      const questions = (payload.q || [])
        .map((item) => (typeof item === "string" ? builtInMap.get(item) : item))
        .filter(Boolean);

      if (questions.length === 0) return;

      switchTab("student");
      document.getElementById("practice-setup").classList.add("hidden");
      const banner = document.getElementById("shared-exam-banner");
      banner.classList.remove("hidden");

      document.getElementById("shared-exam-title").textContent = payload.t || "Đề kiểm tra HSK";
      document.getElementById("shared-exam-note").textContent = payload.n || "Hoàn thành các câu hỏi dưới đây và bấm Nộp bài.";
      document.getElementById("shared-exam-meta").innerHTML = `
        <span class="badge badge-gray">${questions.length} câu hỏi</span>
        <span class="badge badge-gray">${payload.m > 0 ? payload.m + " phút" : "Không giới hạn thời gian"}</span>
        <span class="badge badge-gray">${
          payload.p === "off" ? "Ẩn Pinyin" : payload.p === "on" ? "Hiện Pinyin" : "Tự chọn Pinyin"
        }</span>
      `;

      document.getElementById("btn-start-shared").onclick = () => {
        const name = document.getElementById("student-name-input").value.trim() || "Học viên";
        startQuiz({
          title: payload.t || "Đề kiểm tra HSK",
          note: payload.n || "",
          timeMin: payload.m || 0,
          pinyinMode: payload.p || "allow",
          studentName: name,
          questions
        });
      };
    } catch {
      showToast("Link đề thi không hợp lệ hoặc đã bị cắt ngắn.");
    }
  }

  // Init
  updateBankPill();
  checkSharedExamHash();
  window.addEventListener("hashchange", checkSharedExamHash);
})();
