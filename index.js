/* ============ 1. CONSTANTS & AWARD CATALOG ============ */
const STORAGE_KEY = "discipline-streak-state-v1";
const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const AWARD_CATALOG = [
  { requiredDays: 1, icon: "🌱", name: "Starter" },
  { requiredDays: 3, icon: "🪨", name: "Iron Will" },
  { requiredDays: 7, icon: "🥉", name: "Bronze" },
  { requiredDays: 14, icon: "🥈", name: "Silver" },
  { requiredDays: 30, icon: "🥇", name: "Gold" },
  { requiredDays: 60, icon: "💠", name: "Platinum" },
  { requiredDays: 90, icon: "💎", name: "Diamond" },
  { requiredDays: 180, icon: "👑", name: "Legend" },
  { requiredDays: 365, icon: "🌟", name: "Immortal" },
];

/* ============ 2. STORAGE MODULE ============ */
const StorageService = {
  createDefaultState() {
    return {
      streakStartTimestamp: Date.now(),
      bestStreakMs: 0,
      resetCount: 0,
    };
  },
  loadState() {
    try {
      const rawState = localStorage.getItem(STORAGE_KEY);
      if (!rawState) return this.createDefaultState();
      const parsedState = JSON.parse(rawState);
      if (typeof parsedState.streakStartTimestamp !== "number")
        return this.createDefaultState();
      return { ...this.createDefaultState(), ...parsedState };
    } catch (error) {
      return this.createDefaultState();
    }
  },
  saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* storage unavailable */
    }
  },
};

/* ============ 3. TIME MODULE ============ */
const TimeCalculator = {
  getElapsedMs(startTimestamp) {
    return Math.max(0, Date.now() - startTimestamp);
  },
  splitElapsedMs(elapsedMs) {
    return {
      days: Math.floor(elapsedMs / MS_PER_DAY),
      hours: Math.floor((elapsedMs % MS_PER_DAY) / MS_PER_HOUR),
      minutes: Math.floor((elapsedMs % MS_PER_HOUR) / MS_PER_MINUTE),
      seconds: Math.floor((elapsedMs % MS_PER_MINUTE) / MS_PER_SECOND),
    };
  },
  padTwoDigits(number) {
    return String(number).padStart(2, "0");
  },
  timestampToInputValue(timestamp) {
    const date = new Date(timestamp);
    const localDate = new Date(
      timestamp - date.getTimezoneOffset() * MS_PER_MINUTE,
    );
    return localDate.toISOString().slice(0, 16);
  },
  inputValueToTimestamp(inputValue) {
    return new Date(inputValue).getTime();
  },
};

/* ============ 4. AWARD MODULE ============ */
const AwardService = {
  getUnlockedAwards(elapsedDays) {
    return AWARD_CATALOG.filter((award) => elapsedDays >= award.requiredDays);
  },
  getNextAward(elapsedDays) {
    return (
      AWARD_CATALOG.find((award) => elapsedDays < award.requiredDays) || null
    );
  },
  getPreviousMilestoneDays(elapsedDays) {
    const unlocked = this.getUnlockedAwards(elapsedDays);
    return unlocked.length ? unlocked[unlocked.length - 1].requiredDays : 0;
  },
  calculateProgressToNextAward(elapsedMs) {
    const elapsedDays = elapsedMs / MS_PER_DAY;
    const nextAward = this.getNextAward(elapsedDays);
    if (!nextAward) return 1;
    const previousDays = this.getPreviousMilestoneDays(elapsedDays);
    return (
      (elapsedDays - previousDays) / (nextAward.requiredDays - previousDays)
    );
  },
};

/* ============ 5. MESSAGE MODULE ============ */
const MessageService = {
  tiers: [
    {
      maxDays: 1,
      type: "taunt",
      text: "বোকাচোদা রেন্ডি কোথাকার ১ দিনও পারিসনি, এই টুকু কন্ট্রোল নেই তোর? সেইদিন কেবল জন্ম নিলি এর মধ্যেই মাগী চোদার এতো শখ!",
    },
    {
      maxDays: 3,
      type: "taunt",
      text: "রেন্ডি শালা আজকে বাচ্চা গুলো নষ্ট করিস না 😑 মাত্র ৩ দিন হলো। যদি আজকে হ্যান্ডেল মারিস তাহলে ভেবে নিস, তোর দারা তোর বউ নয় একটা কুকুরও তৃপ্তি পাবে না লেওরা বেহায়া কোথাকার!",
    },
    {
      maxDays: 7,
      type: "taunt",
      text: "৭ সপ্তাহ না মেরে ভাবিস না jony singh হয়ে গেছিস, মহা পুরুষ হতে হলে আরো বহুত দিন টিকে থাকতে হবে। বিশ্বাস নেই তোর উপর তবুও আশা করি পারবি লেওরা, 😗",
    },
    {
      maxDays: 30,
      type: "praise",
      text: "৩০ দিন মারিসনি ভেবে আজ ১০ বার মেরে দিস না, যদি মারিস তাহলে ভাববো ছোট বেলায় মামুন এর কালো দুদ খেয়ে বড় হয়েছিস!",
    },
    {
      maxDays: 90,
      type: "praise",
      text: "দারুণ ডিসিপ্লিন! 🔥 তুমি অনেকের চেয়ে অনেক এগিয়ে।",
    },
    {
      maxDays: Infinity,
      type: "praise",
      text: "অবিশ্বাস্য! 👑 তুমি নিজের মনের রাজা — সালাম তোমাকে!",
    },
  ],
  getMessageForDays(elapsedDays) {
    return this.tiers.find((tier) => elapsedDays < tier.maxDays);
  },
};

/* ============ 6. RENDER MODULE ============ */
const Renderer = {
  elements: {},
  cacheElements() {
    const ids = [
      "ringProgress",
      "ringDays",
      "clockDays",
      "clockHours",
      "clockMinutes",
      "clockSeconds",
      "messageBox",
      "nextAward",
      "statBest",
      "statResets",
      "statAwards",
      "awardsGrid",
      "startInput",
      "feedback",
      "confirmPanel",
    ];
    ids.forEach((id) => {
      this.elements[id] = document.getElementById(id);
    });
    this.elements.ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
  },
  renderClock(parts) {
    const { padTwoDigits } = TimeCalculator;
    this.elements.clockDays.textContent = padTwoDigits(parts.days);
    this.elements.clockHours.textContent = padTwoDigits(parts.hours);
    this.elements.clockMinutes.textContent = padTwoDigits(parts.minutes);
    this.elements.clockSeconds.textContent = padTwoDigits(parts.seconds);
    this.elements.ringDays.textContent = parts.days;
  },
  renderRing(progress) {
    this.elements.ringProgress.style.strokeDashoffset =
      RING_CIRCUMFERENCE * (1 - Math.min(progress, 1));
  },
  renderMessage(elapsedDays) {
    const tier = MessageService.getMessageForDays(elapsedDays);
    this.elements.messageBox.className = "message-box " + tier.type;
    this.elements.messageBox.textContent = tier.text;
  },
  renderNextAward(elapsedMs) {
    const elapsedDays = elapsedMs / MS_PER_DAY;
    const nextAward = AwardService.getNextAward(elapsedDays);
    if (!nextAward) {
      this.elements.nextAward.textContent =
        "🎉 সব Award জেতা শেষ — তুমি সত্যিকারের Immortal!";
      return;
    }
    const daysLeft = Math.ceil(nextAward.requiredDays - elapsedDays);
    this.elements.nextAward.innerHTML =
      "পরের Award: <strong>" +
      nextAward.icon +
      " " +
      nextAward.name +
      "</strong> — আর " +
      daysLeft +
      " দিন বাকি";
  },
  renderStats(state, elapsedMs) {
    const bestMs = Math.max(state.bestStreakMs, elapsedMs);
    this.elements.statBest.textContent = Math.floor(bestMs / MS_PER_DAY) + "d";
    this.elements.statResets.textContent = state.resetCount;
    this.elements.statAwards.textContent = AwardService.getUnlockedAwards(
      elapsedMs / MS_PER_DAY,
    ).length;
  },
  renderAwards(elapsedMs) {
    const elapsedDays = elapsedMs / MS_PER_DAY;
    this.elements.awardsGrid.innerHTML = AWARD_CATALOG.map((award) => {
      const isUnlocked = elapsedDays >= award.requiredDays;
      const daysLeft = Math.ceil(award.requiredDays - elapsedDays);
      const statusText = isUnlocked
        ? "✔ জেতা হয়েছে"
        : "আর " + daysLeft + " দিন";
      return (
        '<div class="award ' +
        (isUnlocked ? "unlocked" : "locked") +
        '">' +
        '<div class="award-icon">' +
        (isUnlocked ? award.icon : "🔒") +
        "</div>" +
        '<div class="award-name">' +
        award.name +
        "</div>" +
        '<div class="award-days">' +
        award.requiredDays +
        " দিন</div>" +
        '<div class="award-status">' +
        statusText +
        "</div></div>"
      );
    }).join("");
  },
  renderAll(state) {
    const elapsedMs = TimeCalculator.getElapsedMs(state.streakStartTimestamp);
    const parts = TimeCalculator.splitElapsedMs(elapsedMs);
    this.renderClock(parts);
    this.renderRing(AwardService.calculateProgressToNextAward(elapsedMs));
    this.renderMessage(elapsedMs / MS_PER_DAY);
    this.renderNextAward(elapsedMs);
    this.renderStats(state, elapsedMs);
    this.renderAwards(elapsedMs);
  },
  showFeedback(text) {
    this.elements.feedback.textContent = text;
  },
  toggleConfirmPanel(isOpen) {
    this.elements.confirmPanel.classList.toggle("open", isOpen);
  },
  syncStartInput(timestamp) {
    this.elements.startInput.value =
      TimeCalculator.timestampToInputValue(timestamp);
  },
};

/* ============ 7. APP CONTROLLER ============ */
const StreakApp = {
  state: null,
  tickIntervalId: null,
  init() {
    Renderer.cacheElements();
    this.state = StorageService.loadState();
    StorageService.saveState(this.state);
    Renderer.syncStartInput(this.state.streakStartTimestamp);
    Renderer.renderAll(this.state);
    this.bindEvents();
    this.startTicking();
  },
  startTicking() {
    clearInterval(this.tickIntervalId);
    this.tickIntervalId = setInterval(
      () => Renderer.renderAll(this.state),
      MS_PER_SECOND,
    );
  },
  bindEvents() {
    document
      .getElementById("saveStartButton")
      .addEventListener("click", () => this.handleSetStartTime());
    document
      .getElementById("openResetButton")
      .addEventListener("click", () => Renderer.toggleConfirmPanel(true));
    document
      .getElementById("cancelResetButton")
      .addEventListener("click", () => Renderer.toggleConfirmPanel(false));
    document
      .getElementById("confirmResetButton")
      .addEventListener("click", () => this.handleResetStreak());
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) Renderer.renderAll(this.state);
    });
  },
  handleSetStartTime() {
    const chosenTimestamp = TimeCalculator.inputValueToTimestamp(
      Renderer.elements.startInput.value,
    );
    if (Number.isNaN(chosenTimestamp)) {
      Renderer.showFeedback("সঠিক তারিখ ও সময় দাও।");
      return;
    }
    if (chosenTimestamp > Date.now()) {
      Renderer.showFeedback("ভবিষ্যতের সময় দেওয়া যাবে না।");
      return;
    }
    this.state.streakStartTimestamp = chosenTimestamp;
    StorageService.saveState(this.state);
    Renderer.showFeedback("");
    Renderer.renderAll(this.state);
  },
  handleResetStreak() {
    const currentStreakMs = TimeCalculator.getElapsedMs(
      this.state.streakStartTimestamp,
    );
    this.state.bestStreakMs = Math.max(
      this.state.bestStreakMs,
      currentStreakMs,
    );
    this.state.resetCount += 1;
    this.state.streakStartTimestamp = Date.now();
    StorageService.saveState(this.state);
    Renderer.syncStartInput(this.state.streakStartTimestamp);
    Renderer.toggleConfirmPanel(false);
    Renderer.renderAll(this.state);
  },
};

StreakApp.init();
