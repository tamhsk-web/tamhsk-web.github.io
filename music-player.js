// Trình phát nhạc nền nhẹ nhàng dạng nổi có thể thu nhỏ (góc dưới bên trái)
// - Mặc định TẮT và THU NHỎ (đúng chuẩn Autoplay trình duyệt)
// - Hỗ trợ file MP3 trong thư mục music/ (preload="none") + tự động dùng nhạc ngũ cung nhẹ Web Audio nếu chưa có file MP3
// - Tự động hạ nhỏ âm lượng (ducking) khi học viên bấm Nghe phát âm tiếng Trung
(() => {
  const STORAGE_VOL = "hsk_music_vol_v1";
  const TRACKS = [
    { title: "Nhạc cổ phong nhẹ 1 (Guzheng)", src: "music/track1.mp3", scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25] },
    { title: "Nhạc thư giãn học tập 2 (Piano)", src: "music/track2.mp3", scale: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33] },
    { title: "Nhạc thiền tĩnh tâm 3 (Trà đạo)", src: "music/track3.mp3", scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0] }
  ];

  const fab = document.getElementById("music-fab");
  const panel = document.getElementById("music-panel");
  const btnMin = document.getElementById("music-btn-min");
  const btnPlay = document.getElementById("music-btn-play");
  const btnPrev = document.getElementById("music-btn-prev");
  const btnNext = document.getElementById("music-btn-next");
  const volSlider = document.getElementById("music-volume");
  const titleEl = document.getElementById("music-track-title");
  const audio = document.getElementById("bg-audio");
  if (!fab || !panel || !audio) return;

  let idx = 0;
  let isPlaying = false;
  let isDucked = false;
  let usingSynth = false;
  let audioCtx = null;
  let masterGain = null;
  let synthTimer = null;

  const savedVol = parseFloat(localStorage.getItem(STORAGE_VOL));
  let baseVol = !Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1 ? savedVol : 0.2;
  volSlider.value = Math.round(baseVol * 100);
  audio.volume = baseVol;

  function updateUI() {
    titleEl.textContent = TRACKS[idx].title;
    btnPlay.textContent = isPlaying ? "⏸ Tạm dừng" : "▶ Phát nhạc";
    fab.classList.toggle("is-playing", isPlaying);
    fab.title = isPlaying ? `Đang phát: ${TRACKS[idx].title} (bấm để mở rộng)` : "Mở trình phát nhạc nền";
  }

  function applyVolume() {
    const v = isDucked ? Math.min(baseVol, 0.03) : baseVol;
    audio.volume = v;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(v * 0.35, audioCtx.currentTime, 0.12);
    }
  }

  function stopSynth() {
    clearInterval(synthTimer);
    synthTimer = null;
    usingSynth = false;
  }

  function startSynth() {
    stopSynth();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      masterGain = audioCtx.createGain();
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    usingSynth = true;
    applyVolume();

    const playNote = () => {
      if (!isPlaying || !usingSynth || !audioCtx) return;
      const scale = TRACKS[idx].scale;
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const now = audioCtx.currentTime;

      const osc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.6, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(noteGain);
      noteGain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 2.5);
    };

    playNote();
    synthTimer = setInterval(playNote, 1650);
  }

  async function playCurrent() {
    stopSynth();
    audio.src = TRACKS[idx].src;
    applyVolume();
    try {
      await audio.play();
      isPlaying = true;
      updateUI();
    } catch {
      // If MP3 file not yet uploaded in music/, seamlessly play gentle pentatonic synth
      isPlaying = true;
      startSynth();
      updateUI();
    }
  }

  function pauseAll() {
    isPlaying = false;
    audio.pause();
    stopSynth();
    updateUI();
  }

  fab.addEventListener("click", () => {
    fab.classList.add("hidden");
    panel.classList.remove("hidden");
  });

  btnMin.addEventListener("click", () => {
    panel.classList.add("hidden");
    fab.classList.remove("hidden");
  });

  btnPlay.addEventListener("click", () => {
    if (isPlaying) pauseAll();
    else playCurrent();
  });

  btnPrev.addEventListener("click", () => {
    idx = (idx - 1 + TRACKS.length) % TRACKS.length;
    if (isPlaying) playCurrent();
    else updateUI();
  });

  btnNext.addEventListener("click", () => {
    idx = (idx + 1) % TRACKS.length;
    if (isPlaying) playCurrent();
    else updateUI();
  });

  audio.addEventListener("ended", () => {
    idx = (idx + 1) % TRACKS.length;
    playCurrent();
  });

  volSlider.addEventListener("input", () => {
    baseVol = Math.max(0, Math.min(1, parseInt(volSlider.value, 10) / 100));
    localStorage.setItem(STORAGE_VOL, String(baseVol));
    applyVolume();
  });

  // Auto-duck volume when Chinese pronunciation TTS plays
  window.addEventListener("hsk-tts-start", () => {
    isDucked = true;
    applyVolume();
  });
  window.addEventListener("hsk-tts-end", () => {
    isDucked = false;
    applyVolume();
  });

  updateUI();
})();
