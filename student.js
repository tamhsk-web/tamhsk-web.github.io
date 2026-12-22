(() => {
  const STORAGE_HISTORY = "hsk_studio_history_v2";
  const sb = window.sb;
  const SKILL_LABELS = window.HSK_SKILL_LABELS;
  const LETTERS = window.HSK_LETTERS;
  const escapeHTML = window.hskEscapeHTML;
  const showToast = window.hskShowToast;

  let loadedExam = null;
  let activeQuiz = null; // { mode: 'exam'|'practice', slug, title, note, timeMin, pinyinMode, studentName, studentClass, questions, answers: { [qid]: optIdx }, reviewMap: { [qid]: reviewObj }, submitted, startedAt }
  let timerInterval = null;
  let remainingSeconds = 0;

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_HISTORY) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(list.slice(0, 50)));
    } catch {}
  }

  // Tabs & Drawer
  if (window.hskInitDrawer) window.hskInitDrawer();

  function activateStudentTab(tab) {
    document.querySelectorAll(".sidenav-btn[data-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${tab}`);
    });
    if (tab === "history") renderHistory();
  }

  document.querySelectorAll(".sidenav-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => activateStudentTab(btn.dataset.tab));
  });

  if (window.location.hash === "#history") {
    activateStudentTab("history");
  }

  // Load Exam by Slug from Server (NO answers returned)
  async function loadExamBySlug(slug) {
    const clean = (slug || "").trim();
    if (!clean) {
      showToast("Vui lòng nhập mã đề thi.");
      return;
    }

    const btn = document.getElementById("btn-load-exam-code");
    btn.disabled = true;
    btn.textContent = "Đang tải...";

    const { data, error } = await sb.rpc("get_exam_for_student", { p_slug: clean });

    btn.disabled = false;
    btn.textContent = "Mở đề thi";

    if (error) {
      showToast("Lỗi tải đề thi: " + error.message);
      return;
    }
    if (!data || !data.questions || data.questions.length === 0) {
      showToast("Không tìm thấy mã đề này hoặc giáo viên đã khóa nhận bài.");
      return;
    }

    loadedExam = data;
    document.getElementById("exam-code-card").classList.add("hidden");
    document.getElementById("practice-setup").classList.add("hidden");
    document.getElementById("shared-exam-banner").classList.remove("hidden");

    document.getElementById("shared-exam-title").textContent = data.title;
    document.getElementById("shared-exam-note").textContent =
      data.note || "Hoàn thành các câu hỏi bên dưới rồi bấm Nộp bài để máy chủ chấm điểm.";
    document.getElementById("shared-exam-meta").innerHTML = `
      <span class="badge badge-gray">Mã đề: ${escapeHTML(data.slug)}</span>
      <span class="badge badge-gray">${data.questions.length} câu hỏi</span>
      <span class="badge badge-gray">${data.time_limit_min > 0 ? data.time_limit_min + " phút" : "Không giới hạn thời gian"}</span>
      <span class="badge badge-gray">${
        data.pinyin_mode === "off" ? "Ẩn Pinyin" : data.pinyin_mode === "on" ? "Hiện Pinyin" : "Tự chọn Pinyin"
      }</span>
    `;
  }

  document.getElementById("btn-load-exam-code").addEventListener("click", () => {
    loadExamBySlug(document.getElementById("exam-code-input").value);
  });

  document.getElementById("btn-cancel-shared").addEventListener("click", () => {
    loadedExam = null;
    document.getElementById("shared-exam-banner").classList.add("hidden");
    document.getElementById("exam-code-card").classList.remove("hidden");
    document.getElementById("practice-setup").classList.remove("hidden");
    history.replaceState(null, "", window.location.pathname);
  });

  document.getElementById("btn-start-shared").addEventListener("click", () => {
    if (!loadedExam) return;
    const name = document.getElementById("student-name-input").value.trim();
    const cls = document.getElementById("student-class-input").value.trim();
    if (!name) {
      showToast("Vui lòng nhập họ và tên học viên trước khi bắt đầu.");
      document.getElementById("student-name-input").focus();
      return;
    }

    startQuiz({
      mode: "exam",
      slug: loadedExam.slug,
      title: loadedExam.title,
      note: loadedExam.note,
      timeMin: loadedExam.time_limit_min || 0,
      pinyinMode: loadedExam.pinyin_mode || "allow",
      studentName: name,
      studentClass: cls,
      questions: loadedExam.questions
    });
  });

  // Start Practice Mode (Fetches random system questions from server WITHOUT answers)
  document.getElementById("btn-start-practice").addEventListener("click", async () => {
    const levelVal = document.getElementById("filter-level").value;
    const skillVal = document.getElementById("filter-skill").value;
    const countVal = parseInt(document.getElementById("filter-count").value, 10);
    const timeMin = parseInt(document.getElementById("filter-time").value, 10);
    const showPinyin = document.getElementById("toggle-pinyin-setup").checked;
    const studentName = document.getElementById("practice-student-name").value.trim() || "Học viên";

    const btn = document.getElementById("btn-start-practice");
    btn.disabled = true;
    btn.textContent = "Đang tạo đề...";

    const { data, error } = await sb.rpc("get_practice_questions", {
      p_level: levelVal === "all" ? null : parseInt(levelVal, 10),
      p_skill: skillVal,
      p_limit: countVal
    });

    btn.disabled = false;
    btn.textContent = "Bắt đầu luyện tập";

    if (error) {
      showToast("Không thể tải câu hỏi: " + error.message);
      return;
    }
    if (!data || data.length === 0) {
      showToast("Không tìm thấy câu hỏi phù hợp bộ lọc này.");
      return;
    }

    const levelLabel = levelVal === "all" ? "HSK 1–6" : `HSK ${levelVal}`;
    const skillLabel = skillVal === "all" ? "Tổng hợp" : SKILL_LABELS[skillVal];

    startQuiz({
      mode: "practice",
      slug: null,
      title: `Luyện tập ${levelLabel} — ${skillLabel}`,
      note: "",
      timeMin,
      pinyinMode: showPinyin ? "allow" : "allow-off",
      studentName,
      studentClass: "",
      questions: data
    });
  });

  function startQuiz(config) {
    clearInterval(timerInterval);
    activeQuiz = {
      ...config,
      answers: {},
      reviewMap: {},
      submitted: false,
      startedAt: Date.now()
    };

    document.getElementById("exam-code-card").classList.add("hidden");
    document.getElementById("practice-setup").classList.add("hidden");
    document.getElementById("shared-exam-banner").classList.add("hidden");
    document.getElementById("quiz-panel").classList.remove("hidden");
    document.getElementById("result-summary").classList.add("hidden");
    document.getElementById("quiz-bottom-submit").classList.remove("hidden");
    document.getElementById("btn-submit-quiz").classList.remove("hidden");

    document.getElementById("quiz-title-display").textContent = activeQuiz.title;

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
          showToast("Hết giờ! Hệ thống đang tự động nộp bài lên máy chủ...");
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
      .filter(({ q }) => {
        if (!activeQuiz.submitted || reviewFilter === "all") return true;
        const rev = activeQuiz.reviewMap[q.id];
        return rev ? !rev.is_correct : true;
      });

    if (items.length === 0) {
      container.innerHTML = `<div class="card"><p class="muted">Tuyệt vời! Bạn không làm sai câu nào.</p></div>`;
      return;
    }

    container.innerHTML = items
      .map(({ q, idx }) => {
        const chosen = activeQuiz.answers[q.id];
        const rev = activeQuiz.reviewMap[q.id];
        const speakText = (q.passage ? q.passage + "。" : "") + (q.zh || "");
        const hasChinese = /[\u4e00-\u9fff]/.test(speakText);

        const optionsHTML = q.options
          .map((opt, optIdx) => {
            let cls = "option-btn";
            if (!activeQuiz.submitted) {
              if (chosen === optIdx) cls += " selected";
            } else if (rev) {
              if (optIdx === rev.answer) cls += " correct";
              else if (chosen === optIdx && chosen !== rev.answer) cls += " wrong";
            }
            return `
              <button class="${cls}" data-qid="${escapeHTML(q.id)}" data-optidx="${optIdx}" ${activeQuiz.submitted ? "disabled" : ""}>
                <span class="opt-letter">${LETTERS[optIdx]}</span>
                <span class="zh">${escapeHTML(opt)}</span>
              </button>
            `;
          })
          .join("");

        const explainHTML =
          activeQuiz.submitted && rev
            ? `<div class="q-explain">
                 <strong>Đáp án đúng: ${LETTERS[rev.answer]}</strong> — ${escapeHTML(rev.explain || "")}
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

    container.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeQuiz.submitted) return;
        const qid = btn.dataset.qid;
        const optIdx = parseInt(btn.dataset.optidx, 10);
        activeQuiz.answers[qid] = optIdx;
        renderQuizQuestions("all");
        updateProgressText();
      });
    });

    container.querySelectorAll(".btn-speak").forEach((btn) => {
      btn.addEventListener("click", () => window.hskSpeakChinese(btn.dataset.speak));
    });
  }

  document.getElementById("toggle-pinyin-live").addEventListener("change", (e) => {
    const show = e.target.checked;
    document.querySelectorAll("#quiz-questions-list .q-pinyin").forEach((el) => {
      el.classList.toggle("hidden", !show);
    });
  });

  // Submit to Server for Official Grading
  async function submitQuiz() {
    if (!activeQuiz || activeQuiz.submitted) return;
    clearInterval(timerInterval);

    const btnTop = document.getElementById("btn-submit-quiz");
    const btnBot = document.getElementById("btn-submit-quiz-bottom");
    btnTop.disabled = true;
    btnBot.disabled = true;
    btnBot.textContent = "Đang chấm điểm trên máy chủ...";

    const elapsedSec = Math.max(1, Math.round((Date.now() - activeQuiz.startedAt) / 1000));
    let res;

    if (activeQuiz.mode === "exam") {
      res = await sb.rpc("submit_exam", {
        p_slug: activeQuiz.slug,
        p_student_name: activeQuiz.studentName,
        p_student_class: activeQuiz.studentClass || null,
        p_answers: activeQuiz.answers,
        p_duration_sec: elapsedSec
      });
    } else {
      res = await sb.rpc("grade_practice", {
        p_question_ids: activeQuiz.questions.map((q) => q.id),
        p_answers: activeQuiz.answers
      });
    }

    btnTop.disabled = false;
    btnBot.disabled = false;
    btnBot.textContent = "Nộp bài & Chấm điểm";

    if (res.error) {
      showToast("Lỗi khi nộp bài: " + res.error.message);
      return;
    }

    const result = res.data;
    activeQuiz.submitted = true;
    activeQuiz.reviewMap = {};
    (result.review || []).forEach((r) => {
      activeQuiz.reviewMap[r.id] = r;
    });

    const pct = result.score_pct;
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;

    let grade = "Cần cố gắng";
    let gradeCls = "badge badge-red";
    if (pct >= 85) {
      grade = "Xuất sắc";
      gradeCls = "badge badge-green";
    } else if (pct >= 65) {
      grade = "Khá tốt";
      gradeCls = "badge badge-green";
    } else if (pct >= 50) {
      grade = "Đạt yêu cầu";
      gradeCls = "badge badge-amber";
    }

    const badgeEl = document.getElementById("result-grade-badge");
    badgeEl.textContent = grade;
    badgeEl.className = gradeCls;

    document.getElementById("result-headline").textContent =
      `Kết quả: ${result.correct_count} / ${result.total_count} câu đúng`;
    document.getElementById("result-meta").textContent =
      `Học viên: ${activeQuiz.studentName}${activeQuiz.studentClass ? " (" + activeQuiz.studentClass + ")" : ""} • Thời gian: ${mins} phút ${secs} giây` +
      (activeQuiz.mode === "exam" ? " • Đã gửi điểm cho Giáo viên ✓" : "");
    document.getElementById("result-score-pct").textContent = `${pct}%`;

    document.getElementById("result-summary").classList.remove("hidden");
    document.getElementById("quiz-bottom-submit").classList.add("hidden");
    document.getElementById("btn-submit-quiz").classList.add("hidden");

    const history = loadHistory();
    history.unshift({
      date: new Date().toLocaleString("vi-VN"),
      title: activeQuiz.title,
      studentName: activeQuiz.studentName,
      correct: result.correct_count,
      total: result.total_count,
      pct
    });
    saveHistory(history);

    renderQuizQuestions("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.getElementById("btn-submit-quiz").addEventListener("click", submitQuiz);
  document.getElementById("btn-submit-quiz-bottom").addEventListener("click", submitQuiz);

  function exitQuiz() {
    clearInterval(timerInterval);
    activeQuiz = null;
    loadedExam = null;
    document.getElementById("quiz-panel").classList.add("hidden");
    document.getElementById("shared-exam-banner").classList.add("hidden");
    document.getElementById("exam-code-card").classList.remove("hidden");
    document.getElementById("practice-setup").classList.remove("hidden");
    history.replaceState(null, "", window.location.pathname);
  }

  document.getElementById("btn-exit-quiz").addEventListener("click", exitQuiz);
  document.getElementById("btn-new-quiz").addEventListener("click", exitQuiz);
  document.getElementById("btn-filter-all-review").addEventListener("click", () => renderQuizQuestions("all"));
  document.getElementById("btn-filter-wrong-review").addEventListener("click", () => renderQuizQuestions("wrong"));

  // Auto-fill Họ tên & Lớp from logged-in Student profile
  function applyStudentProfileToInputs(profile) {
    if (!profile) return;
    const nameInput = document.getElementById("student-name-input");
    const classInput = document.getElementById("student-class-input");
    const practiceNameInput = document.getElementById("practice-student-name");
    if (nameInput && !nameInput.value && profile.full_name) nameInput.value = profile.full_name;
    if (classInput && !classInput.value && profile.class_name) classInput.value = profile.class_name;
    if (practiceNameInput && !practiceNameInput.value && profile.full_name) practiceNameInput.value = profile.full_name;
  }

  window.addEventListener("hsk-student-auth-changed", (e) => {
    applyStudentProfileToInputs(e.detail?.profile);
    if (document.getElementById("view-history")?.classList.contains("active")) {
      renderHistory();
    }
  });
  if (window.hskCurrentStudent?.profile) {
    applyStudentProfileToInputs(window.hskCurrentStudent.profile);
  }

  // Local + Cloud Synced History
  async function renderHistory() {
    const localList = loadHistory();
    const container = document.getElementById("history-list");
    let html = "";

    const user = window.hskCurrentStudent?.user;
    if (user) {
      const { data: cloudRows, error } = await sb.rpc("get_student_submissions");
      if (!error && cloudRows && cloudRows.length > 0) {
        html += `<div class="muted" style="font-weight:600; margin-bottom:8px;">☁️ Lịch sử bài thi đã đồng bộ trên tài khoản (${cloudRows.length})</div>`;
        html += cloudRows
          .map(
            (r) => `
            <div class="history-row">
              <div>
                <strong>${escapeHTML(r.exam_title)}</strong>
                <div class="muted">${escapeHTML(r.student_name)}${r.student_class ? ` (${escapeHTML(r.student_class)})` : ""} • ${new Date(r.submitted_at).toLocaleString("vi-VN")}</div>
              </div>
              <span class="badge ${r.score_pct >= 65 ? "badge-green" : "badge-amber"}">
                ${r.correct_count}/${r.total_count} (${r.score_pct}%)
              </span>
            </div>
          `
          )
          .join("");
      }
    }

    if (localList.length > 0) {
      if (html) html += `<div class="muted" style="font-weight:600; margin:16px 0 8px;">📱 Lịch sử lưu trên thiết bị này</div>`;
      html += localList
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

    if (!html) {
      container.innerHTML = `<p class="muted">Chưa có lịch sử làm bài nào.${!user ? " Đăng nhập tài khoản Học viên để đồng bộ điểm giữa điện thoại và máy tính!" : ""}</p>`;
      return;
    }
    container.innerHTML = html;
  }

  document.getElementById("btn-clear-history").addEventListener("click", () => {
    saveHistory([]);
    renderHistory();
    showToast("Đã xóa lịch sử trên thiết bị này.");
  });

  // Track page visit & auto-load if URL has ?exam=slug or ?practice_level=X&practice_skill=grammar
  if (window.hskTrackVisit) window.hskTrackVisit("Trang chủ");
  const params = new URLSearchParams(window.location.search);
  const examSlug = params.get("exam");
  const pLevel = params.get("practice_level");
  const pSkill = params.get("practice_skill");
  if (examSlug) {
    loadExamBySlug(examSlug);
  } else if (pLevel || pSkill) {
    if (pLevel) document.getElementById("filter-level").value = pLevel;
    if (pSkill) document.getElementById("filter-skill").value = pSkill;
    document.getElementById("btn-start-practice").click();
  }
})();
