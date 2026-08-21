(function () {
  // Auth guard
  if (!sessionStorage.getItem("tsb_user")) {
    window.location.href = "index.html";
    return;
  }

  // Read topic from URL
  const params = new URLSearchParams(window.location.search);
  const topicId = params.get("topic");
  const topic = TOPICS.find(t => t.id === topicId);

  if (!topic) {
    window.location.href = "topics.html";
    return;
  }

  // Set header labels
  document.getElementById("topicLabel").textContent = topic.nameEn + " Practice";
  document.getElementById("topicLabelTa").textContent = topic.name;

  // Shuffle words
  const words = [...topic.words].sort(() => Math.random() - 0.5);

  let currentIndex = 0;
  let timerInterval = null;
  let timeLeft = TIMER_SECONDS;
  let locked = false; // prevent double-submit during feedback pause

  const results = []; // { hint, word, given, status: 'correct'|'wrong'|'skipped' }

  // DOM refs
  const hintEl      = document.getElementById("hintWord");
  const inputEl     = document.getElementById("answerInput");
  const progressEl  = document.getElementById("progressLabel");
  const timerBarEl  = document.getElementById("timerBar");
  const timerNumEl  = document.getElementById("timerNumber");
  const feedbackEl  = document.getElementById("feedbackBanner");
  const submitBtn   = document.getElementById("submitBtn");
  const skipBtn     = document.getElementById("skipBtn");

  function loadWord() {
    if (currentIndex >= words.length) {
      endSession();
      return;
    }

    locked = false;
    const w = words[currentIndex];
    hintEl.textContent = w.hint;
    inputEl.value = "";
    inputEl.className = "answer-input mb-3";
    inputEl.disabled = false;
    inputEl.focus();

    feedbackEl.style.display = "none";
    feedbackEl.className = "feedback-banner";

    submitBtn.disabled = false;
    skipBtn.disabled = false;

    progressEl.textContent = `Word ${currentIndex + 1} of ${words.length}`;

    startTimer();
  }

  function startTimer() {
    clearInterval(timerInterval);
    timeLeft = TIMER_SECONDS;
    updateTimerUI();

    timerInterval = setInterval(() => {
      timeLeft--;
      updateTimerUI();
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        autoSubmit();
      }
    }, 1000);
  }

  function updateTimerUI() {
    const pct = (timeLeft / TIMER_SECONDS) * 100;
    timerBarEl.style.width = pct + "%";
    timerNumEl.textContent = timeLeft + "s";

    const isLow = timeLeft <= 10;
    timerBarEl.classList.toggle("low", isLow);
    timerNumEl.classList.toggle("low", isLow);
  }

  function autoSubmit() {
    if (locked) return;
    submitAnswer(true);
  }

  function normalize(str) {
    return str.trim().replace(/\s+/g, "");
  }

  window.submitAnswer = function (timedOut) {
    if (locked) return;
    locked = true;
    clearInterval(timerInterval);

    inputEl.disabled = true;
    submitBtn.disabled = true;
    skipBtn.disabled = true;

    const given = normalize(inputEl.value);
    const correct = normalize(words[currentIndex].word);
    const isCorrect = given === correct;

    const status = timedOut && given === ""
      ? "skipped"
      : isCorrect ? "correct" : "wrong";

    results.push({
      hint:   words[currentIndex].hint,
      word:   correct,
      given:  given,
      status: status,
    });

    // Visual feedback on input
    if (status === "correct") {
      inputEl.classList.add("correct");
      inputEl.value = correct;
      showFeedback("correct", "✓ சரி! — " + correct);
    } else if (status === "wrong") {
      inputEl.classList.add("wrong");
      showFeedback("wrong", "✗ தவறு — சரியான விடை: " + correct);
    } else {
      showFeedback("wrong", "⏱ நேரம் முடிந்தது — சரியான விடை: " + correct);
    }

    // Advance after a short pause so the student can read the feedback
    setTimeout(() => {
      currentIndex++;
      loadWord();
    }, 1800);
  };

  window.skipWord = function () {
    if (locked) return;
    locked = true;
    clearInterval(timerInterval);

    results.push({
      hint:   words[currentIndex].hint,
      word:   normalize(words[currentIndex].word),
      given:  "",
      status: "skipped",
    });

    currentIndex++;
    loadWord();
  };

  function showFeedback(type, message) {
    feedbackEl.textContent = message;
    feedbackEl.className = "feedback-banner " + type;
    feedbackEl.style.display = "block";
  }

  function endSession() {
    clearInterval(timerInterval);
    sessionStorage.setItem("tsb_results", JSON.stringify(results));
    sessionStorage.setItem("tsb_topic", JSON.stringify({ id: topic.id, name: topic.name, nameEn: topic.nameEn }));
    window.location.href = "results.html";
  }

  // Start
  loadWord();
})();
