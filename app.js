const STORAGE_KEY = "shecareData";

function relativeDate(daysAgo) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return dateInputValue(date);
}

const defaultData = {
  user: null,
  accounts: [],
  cycles: [
    { start: relativeDate(11), end: relativeDate(7), symptoms: ["Cramps", "Fatigue"] },
    { start: relativeDate(39), end: relativeDate(35), symptoms: ["Bloating"] },
    { start: relativeDate(67), end: relativeDate(63), symptoms: ["Headache"] }
  ],
  symptoms: [],
  pregnancyWeek: 12,
  pregnancyMonth: 3,
  appointments: []
};

let data = loadData();
let calendarDate = new Date();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...defaultData,
      ...saved,
      accounts: Array.isArray(saved.accounts) ? saved.accounts : defaultData.accounts,
      cycles: Array.isArray(saved.cycles) ? saved.cycles : defaultData.cycles,
      symptoms: Array.isArray(saved.symptoms) ? saved.symptoms : defaultData.symptoms,
      appointments: Array.isArray(saved.appointments) ? saved.appointments : defaultData.appointments
    };
  } catch {
    return { ...defaultData };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function parseDate(value) {
  return new Date(value + "T12:00:00");
}

function formatDate(date, options) {
  return date.toLocaleDateString("en-US", options);
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function dateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "SC";
}

function getAverageCycleLength() {
  if (data.cycles.length < 2) return 28;
  const sorted = [...data.cycles].sort((a, b) => parseDate(a.start) - parseDate(b.start));
  const lengths = [];
  for (let i = 1; i < sorted.length; i++) {
    lengths.push(daysBetween(parseDate(sorted[i - 1].start), parseDate(sorted[i].start)));
  }
  return lengths.length ? Math.round(lengths.reduce((sum, value) => sum + value, 0) / lengths.length) : 28;
}

function getPredictedPeriod() {
  if (!data.cycles.length) return addDays(new Date(), 28);
  const latest = [...data.cycles].sort((a, b) => parseDate(b.start) - parseDate(a.start))[0];
  return addDays(parseDate(latest.start), getAverageCycleLength());
}

function setView(viewName) {
  document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
  document.querySelectorAll(".nav-item[data-view]").forEach(item => item.classList.remove("active"));
  const view = document.getElementById(`${viewName}View`);
  if (view) view.classList.add("active");
  const nav = document.querySelector(`.nav-item[data-view="${viewName}"]`);
  if (nav) nav.classList.add("active");
  document.getElementById("sidebar")?.classList.remove("open");
  document.querySelector(".sidebar").classList.remove("open");

  const titles = { dashboard: `Good morning, <span id="headerName">${data.user?.name?.split(" ")[0] || "Sofia"}</span>`, cycle: "Cycle tracker", pregnancy: "Pregnancy guidance", appointments: "Antenatal appointments", profile: "My profile" };
  const title = document.getElementById("pageTitle");
  if (viewName === "dashboard") title.innerHTML = titles.dashboard;
  else title.textContent = titles[viewName];
}

function renderUser() {
  const name = data.user?.name || "Sofia Johnson";
  const email = data.user?.email || "sofia@example.com";
  const firstName = name.split(" ")[0];
  document.getElementById("headerName").textContent = firstName;
  document.getElementById("avatarInitials").textContent = initials(name);
  document.getElementById("profileName").textContent = name;
  document.getElementById("profileEmail").textContent = email;
  document.getElementById("profileAvatar").textContent = initials(name);
  document.getElementById("profileNameInput").value = name;
  document.getElementById("profileEmailInput").value = email;
  document.getElementById("profileDobInput").value = data.user?.dob || "";
  document.getElementById("profileBloodInput").value = data.user?.blood || "";
}

function renderAuth() {
  const authScreen = document.getElementById("authScreen");
  authScreen.classList.toggle("hidden", Boolean(data.user));
}

function renderDashboard() {
  const today = new Date();
  document.getElementById("todayLabel").textContent = formatDate(today, { weekday: "long", month: "long", day: "numeric" });
  const predicted = getPredictedPeriod();
  const daysUntil = Math.max(0, daysBetween(today, predicted));
  document.getElementById("nextPeriodText").textContent = daysUntil === 0 ? "Period due today" : `Next period in ${daysUntil} days`;
  document.getElementById("nextPeriodDate").textContent = `Estimated for ${formatDate(predicted, { month: "long", day: "numeric" })}`;
  const latest = data.cycles.length ? [...data.cycles].sort((a, b) => parseDate(b.start) - parseDate(a.start))[0] : null;
  const cycleDay = latest ? Math.max(1, daysBetween(parseDate(latest.start), today) + 1) : 1;
  document.getElementById("cycleDay").textContent = cycleDay;
  renderMiniCalendar();
  renderDashboardAppointment();
}

function renderMiniCalendar() {
  const container = document.getElementById("dashboardCalendar");
  const today = new Date();
  const start = addDays(today, -today.getDay() + 1);
  container.innerHTML = "";
  ["M", "T", "W", "T", "F", "S", "S"].forEach((day, index) => {
    const date = addDays(start, index);
    const wrapper = document.createElement("div");
    const period = data.cycles.some(cycle => date >= parseDate(cycle.start) && date <= parseDate(cycle.end));
    wrapper.innerHTML = `<span>${day}</span><i class="${period ? "period" : ""} ${date.toDateString() === today.toDateString() ? "today" : ""}">${date.getDate()}</i>`;
    container.appendChild(wrapper);
  });
}

function renderCycleCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  document.getElementById("calendarMonth").textContent = formatDate(calendarDate, { month: "long", year: "numeric" });
  const grid = document.getElementById("cycleCalendar");
  grid.innerHTML = "";
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) grid.insertAdjacentHTML("beforeend", '<div class="calendar-day empty"></div>');
  const days = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const predicted = getPredictedPeriod();
  for (let day = 1; day <= days; day++) {
    const date = new Date(year, month, day);
    const dateValue = dateInputValue(date);
    const isPeriod = data.cycles.some(cycle => dateValue >= cycle.start && dateValue <= cycle.end);
    const isPredicted = date.toDateString() === predicted.toDateString();
    const isToday = date.toDateString() === today.toDateString();
    const cell = document.createElement("div");
    cell.className = `calendar-day${isPeriod ? " period" : ""}${isPredicted ? " predicted" : ""}${isToday ? " today" : ""}`;
    cell.innerHTML = `<button title="${formatDate(date, { month: "long", day: "numeric" })}">${day}</button>`;
    grid.appendChild(cell);
  }

  document.getElementById("predictionDay").textContent = predicted.getDate();
  document.getElementById("predictionMonth").textContent = formatDate(predicted, { month: "short" });
  document.getElementById("predictionRange").textContent = `Estimated 5-day window`;
}

function renderCycleHistory() {
  const container = document.getElementById("cycleHistory");
  const sorted = [...data.cycles].sort((a, b) => parseDate(b.start) - parseDate(a.start));
  if (!sorted.length) {
    container.innerHTML = '<p class="saved-message">No cycles recorded yet.</p>';
    return;
  }
  container.innerHTML = sorted.slice(0, 4).map(cycle => {
    const start = parseDate(cycle.start);
    const end = parseDate(cycle.end);
    const length = daysBetween(start, end) + 1;
    return `<div class="history-row"><strong>${formatDate(start, { month: "short", day: "numeric" })} – ${formatDate(end, { month: "short", day: "numeric" })}</strong><span>${length} days</span></div>`;
  }).join("");
}

const weeklyMilestones = [
  "Pregnancy is dated from the first day of the last menstrual period; conception has usually not happened yet.",
  "Ovulation and fertilization may occur around this time in a typical cycle, though timing varies.",
  "Implantation may occur as early development continues.",
  "A home pregnancy test may become positive around the missed period.",
  "Early structures that develop into the brain, spinal cord, and heart are forming.",
  "Early organs and limb buds are developing; symptoms and scan findings vary widely.",
  "The brain and face continue developing, along with early arms and legs.",
  "Fingers and toes are beginning to form as the embryo continues rapid development.",
  "The embryo is growing quickly and facial features continue to develop.",
  "Major organs continue developing; a clinician can advise about appropriate screening.",
  "The fetal period is underway and growth continues; discuss any screening options with your maternity team.",
  "Early movement may occur but is not usually felt yet.",
  "The second trimester begins around this point for many pregnancy-dating systems.",
  "Facial features and body proportions continue to change as the fetus grows.",
  "Bones continue to develop and hearing structures are forming.",
  "Some people may begin to feel movement in the coming weeks; timing differs, especially in a first pregnancy.",
  "Movement and growth continue; keep attending the visits recommended for you.",
  "Some people first notice movement around this period, but there is a broad normal range.",
  "A routine anatomy ultrasound may be offered around this part of pregnancy, depending on local care.",
  "Movement may become more familiar; ask your care team what to expect for your pregnancy.",
  "Growth continues and the care team may discuss test results and upcoming visits.",
  "The lungs and other systems continue maturing; pregnancy experiences differ.",
  "Regular prenatal checks help your team monitor your health and the baby's growth.",
  "The lungs and brain continue developing; ask your clinician about any new symptoms.",
  "Movement patterns may become more noticeable; discuss movement guidance with your maternity team.",
  "The baby continues to grow and practice movements as the third trimester approaches.",
  "The third trimester begins around week 28 in common pregnancy dating.",
  "Brain development and weight gain continue; keep your scheduled prenatal appointments.",
  "Bones are developed but continue to harden, while the lungs keep maturing.",
  "The baby continues gaining weight and movement may feel different as space changes.",
  "The brain and lungs continue developing; discuss birth preparation at a routine visit.",
  "Growth continues and the baby may settle into a position for birth.",
  "The baby keeps gaining weight; your care team can explain which signs need a call.",
  "The lungs continue maturing and the baby is adding body fat.",
  "The baby is nearing term; review your birth and transport plans with your care team.",
  "Many pregnancies are approaching term; ask your clinician what to do if labor signs begin.",
  "Early term begins at 37 weeks, but timing of birth is individual. Keep following your care plan.",
  "The baby continues to grow; discuss any concerns or changes in movement promptly with your care team.",
  "Full term begins at 39 weeks. Your clinician can guide you on monitoring and next steps.",
  "This is the estimated due-date week; only a small proportion of babies arrive on that exact date."
];

const trimesterGuidance = [
  {
    title: "Early pregnancy care",
    summary: "Early development is underway. Arrange prenatal care and discuss medicines, supplements, and screening with a qualified clinician.",
    symptoms: ["Nausea or food aversions", "Tiredness", "Breast tenderness", "Symptoms can vary or be absent"],
    lifestyle: "Stay hydrated, choose foods you can tolerate, and check with a clinician before starting or stopping medicines or supplements.",
    warnings: "Seek urgent medical care for heavy bleeding, severe abdominal pain, fainting, or persistent vomiting that prevents fluids staying down."
  },
  {
    title: "Mid-pregnancy care",
    summary: "Growth continues and some people begin to feel movement. Keep prenatal visits and ask your care team about screening and movement.",
    symptoms: ["Changing body shape", "Back or pelvic discomfort", "Skin changes", "Movement may become noticeable"],
    lifestyle: "Follow your care team's advice on activity, nutrition, and any recommended tests. Ask when and how to contact your maternity service.",
    warnings: "Contact a clinician promptly for bleeding, severe headache or vision changes, fluid leakage, or a concerning change in movement."
  },
  {
    title: "Later pregnancy care",
    summary: "The baby continues to grow as birth approaches. Review your care plan and how to reach your maternity team at any time.",
    symptoms: ["More pressure or discomfort", "Changes in sleep", "Braxton Hicks contractions may occur", "Movement patterns may feel different"],
    lifestyle: "Keep scheduled visits, discuss birth preferences and support, and follow your clinician's advice about movement and labor signs.",
    warnings: "Seek urgent advice for heavy bleeding, severe headache or vision changes, fluid leakage, or reduced or changed fetal movement."
  }
];

const monthlyGuidance = [
  { weeks: "1–4", focus: "Pregnancy dating starts from the last menstrual period; conception may occur near the end of this month.", dos: ["Arrange a prenatal visit if you have a positive test.", "Ask about folic acid and any medicines you take."], donts: ["Do not stop prescribed medicine without medical advice.", "Avoid alcohol, tobacco, and recreational drugs."] },
  { weeks: "5–8", focus: "Early development continues and pregnancy symptoms may begin, but experiences vary.", dos: ["Discuss nausea, hydration, and supplements with your clinician.", "Ask which foods and activities are safe for your situation."], donts: ["Do not take new medicines or herbal products without checking first.", "Avoid raw or undercooked foods that your local health authority advises against."] },
  { weeks: "9–13", focus: "Early pregnancy development continues; your care team can discuss available screening and routine visits.", dos: ["Attend your booked prenatal appointments.", "Ask for help if nausea makes it hard to eat or drink."], donts: ["Do not miss urgent care for heavy bleeding or severe pain.", "Avoid smoking, vaping, and alcohol."] },
  { weeks: "14–17", focus: "Many people enter the second trimester; growth and body changes continue.", dos: ["Follow your care team's nutrition and activity advice.", "Plan ahead for any recommended scans or tests."], donts: ["Do not compare your symptoms or bump with someone else's.", "Avoid changing prescribed treatment without professional advice."] },
  { weeks: "18–22", focus: "Movement may become noticeable and an anatomy scan may be offered, depending on local care.", dos: ["Ask when to expect movement and what changes to report.", "Keep your scan and prenatal appointments."], donts: ["Do not ignore concerns about bleeding, fluid leakage, or movement.", "Do not assume one scan replaces regular prenatal care."] },
  { weeks: "23–27", focus: "The baby continues growing and the third trimester approaches.", dos: ["Discuss any new symptoms at your checkups.", "Ask your clinician about tests and vaccines recommended where you live."], donts: ["Do not start supplements or treatments without checking they are suitable.", "Avoid alcohol, tobacco, and recreational drugs."] },
  { weeks: "28–31", focus: "Later pregnancy care begins; growth and movement continue.", dos: ["Keep prenatal appointments and follow movement advice from your care team.", "Start discussing birth preferences and support."], donts: ["Do not delay contacting your maternity team about reduced movement.", "Do not rely on this guide for urgent symptoms."] },
  { weeks: "32–35", focus: "The baby continues to grow as you prepare for birth and postpartum care.", dos: ["Review how to contact your maternity unit and plan transport.", "Ask questions about labor, feeding, and recovery."], donts: ["Do not ignore severe headache, vision changes, bleeding, or fluid leakage.", "Do not use unverified methods to start labor."] },
  { weeks: "36–40", focus: "Birth may be approaching; the estimated due date is not an exact prediction.", dos: ["Keep your care team’s contact details handy.", "Follow clinician guidance about labor signs and when to come in."], donts: ["Do not wait for an appointment if you have urgent concerns.", "Do not try to induce labor without medical advice."] }
];

function renderPregnancy() {
  const weekSelect = document.getElementById("pregnancyWeek");
  if (!weekSelect.options.length) {
    for (let week = 1; week <= 40; week++) {
      const option = document.createElement("option");
      option.value = week;
      option.textContent = `Week ${week}`;
      weekSelect.appendChild(option);
    }
  }
  const week = Math.min(40, Math.max(1, Number(data.pregnancyWeek) || 12));
  data.pregnancyWeek = week;
  weekSelect.value = week;
  const trimesterIndex = week <= 13 ? 0 : week <= 27 ? 1 : 2;
  const guidance = trimesterGuidance[trimesterIndex];
  const milestone = weeklyMilestones[week - 1];
  document.getElementById("pregnancyContent").innerHTML = `
    <article class="pregnancy-panel featured">
      <div class="pregnancy-illustration">♡</div>
      <div><p class="eyebrow">${guidance.title} · Week ${week}</p><h3>This week's development</h3><p>${milestone}</p></div>
    </article>
    <article class="pregnancy-panel">
      <h3>What you may notice</h3>
      <ul>${guidance.symptoms.map(item => `<li>${item}</li>`).join("")}</ul>
    </article>
    <article class="pregnancy-panel">
      <h3>Care focus</h3>
      <p>${guidance.lifestyle}</p>
    </article>
    <article class="pregnancy-panel warning-panel">
      <h3>When to seek help</h3>
      <p>${guidance.warnings}</p>
    </article>
  `;
  document.getElementById("dashboardPregnancyTitle").textContent = `Week ${week} pregnancy guide`;
  document.getElementById("dashboardPregnancyContent").querySelector("div:last-child").innerHTML =
    `<strong>${guidance.title}</strong><p>${milestone}</p>`;

  const monthSelect = document.getElementById("pregnancyMonth");
  if (!monthSelect.options.length) {
    monthlyGuidance.forEach((month, index) => {
      const option = document.createElement("option");
      option.value = index + 1;
      option.textContent = `Month ${index + 1} · weeks ${month.weeks}`;
      monthSelect.appendChild(option);
    });
  }
  const month = Math.min(9, Math.max(1, Number(data.pregnancyMonth) || 3));
  data.pregnancyMonth = month;
  monthSelect.value = month;
  renderMonthlyPregnancy();
}

function renderMonthlyPregnancy() {
  const month = monthlyGuidance[Number(data.pregnancyMonth) - 1];
  document.getElementById("monthlyPregnancyContent").innerHTML = `
    <article class="pregnancy-panel featured">
      <div class="pregnancy-illustration">♡</div>
      <div><p class="eyebrow">Month ${data.pregnancyMonth} · weeks ${month.weeks}</p><h3>What to expect</h3><p>${month.focus}</p></div>
    </article>
    <article class="pregnancy-panel">
      <h3>Do</h3>
      <ul>${month.dos.map(item => `<li>${item}</li>`).join("")}</ul>
    </article>
    <article class="pregnancy-panel warning-panel">
      <h3>Don't</h3>
      <ul>${month.donts.map(item => `<li>${item}</li>`).join("")}</ul>
    </article>
  `;
}

function appointmentDateTime(appointment) {
  return `${appointment.date}T${appointment.time || "23:59"}`;
}

function getSortedAppointments() {
  return [...data.appointments].sort((a, b) => {
    const statusOrder = (a.status === "completed" ? 1 : 0) - (b.status === "completed" ? 1 : 0);
    return statusOrder || appointmentDateTime(a).localeCompare(appointmentDateTime(b));
  });
}

function formatAppointmentDate(appointment) {
  const date = parseDate(appointment.date);
  const dateText = formatDate(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  return appointment.time ? `${dateText} · ${formatDate(new Date(`${appointment.date}T${appointment.time}`), { hour: "numeric", minute: "2-digit" })}` : dateText;
}

function renderDashboardAppointment() {
  const container = document.getElementById("dashboardAppointmentContent");
  const today = dateInputValue(new Date());
  const next = getSortedAppointments().find(item => item.status !== "completed" && item.date >= today);
  container.replaceChildren();
  const heading = document.createElement("strong");
  const detail = document.createElement("p");
  if (next) {
    heading.textContent = next.title;
    const contacts = [
      next.clinic && `Clinic: ${next.clinic}`,
      next.clinician && `Clinician: ${next.clinician}`,
      next.provider && `Clinician or clinic: ${next.provider}`
    ].filter(Boolean);
    detail.textContent = `${formatAppointmentDate(next)}${contacts.length ? ` · ${contacts.join(" · ")}` : ""}`;
  } else {
    heading.textContent = "No upcoming appointments";
    detail.textContent = "Add a visit to keep your antenatal care organized.";
  }
  container.append(heading, detail);
}

function renderAppointments() {
  const container = document.getElementById("appointmentList");
  const appointments = getSortedAppointments();
  if (!appointments.length) {
    container.innerHTML = '<article class="card appointment-empty"><h3>No appointments yet</h3><p>Add an antenatal visit, scan, or checkup to see it here.</p></article>';
    renderDashboardAppointment();
    return;
  }
  container.replaceChildren();
  appointments.forEach(appointment => {
    const card = document.createElement("article");
    card.className = `card appointment-card${appointment.status === "completed" ? " completed" : ""}`;
    const details = document.createElement("div");
    details.className = "appointment-details";
    const title = document.createElement("h3");
    title.textContent = appointment.title;
    const date = document.createElement("p");
    date.className = "appointment-date";
    date.textContent = formatAppointmentDate(appointment);
    details.append(title, date);
    if (appointment.provider) {
      const provider = document.createElement("p");
      provider.textContent = `Clinician or clinic: ${appointment.provider}`;
      details.appendChild(provider);
    }
    if (appointment.clinic) {
      const clinic = document.createElement("p");
      clinic.textContent = `Clinic: ${appointment.clinic}`;
      details.appendChild(clinic);
    }
    if (appointment.clinician) {
      const clinician = document.createElement("p");
      clinician.textContent = `Clinician: ${appointment.clinician}`;
      details.appendChild(clinician);
    }
    if (appointment.notes) {
      const notes = document.createElement("p");
      notes.className = "appointment-notes";
      notes.textContent = appointment.notes;
      details.appendChild(notes);
    }
    const actions = document.createElement("div");
    actions.className = "appointment-actions";
    const status = document.createElement("span");
    status.className = "appointment-status";
    status.textContent = appointment.status === "completed" ? "Completed" : "Scheduled";
    actions.appendChild(status);
    if (appointment.status !== "completed") {
      const completeButton = document.createElement("button");
      completeButton.type = "button";
      completeButton.className = "secondary-button";
      completeButton.dataset.appointmentAction = "complete";
      completeButton.dataset.appointmentId = appointment.id;
      completeButton.textContent = "Mark completed";
      actions.appendChild(completeButton);
    }
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "text-button";
    removeButton.dataset.appointmentAction = "remove";
    removeButton.dataset.appointmentId = appointment.id;
    removeButton.textContent = "Remove";
    actions.appendChild(removeButton);
    card.append(details, actions);
    container.appendChild(card);
  });
  renderDashboardAppointment();
}

function showAuthTab(tabName, message = "") {
  document.querySelectorAll(".auth-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.auth === tabName);
  });
  document.getElementById("loginForm").classList.toggle("hidden", tabName !== "login");
  document.getElementById("registerForm").classList.toggle("hidden", tabName !== "register");
  const messageElement = document.getElementById("authMessage");
  messageElement.textContent = message;
  messageElement.classList.toggle("hidden", !message);
}

function setupEvents() {
  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  document.querySelectorAll(".auth-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      showAuthTab(tab.dataset.auth);
    });
  });

  document.getElementById("registerForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    data.accounts = data.accounts || [];

    if (data.accounts.some(account => account.email === email)) {
      showAuthTab("register", "An account with this email already exists.");
      return;
    }

    data.accounts.push({ name, email, password });
    data.user = null;
    saveData();
    document.getElementById("registerForm").reset();
    document.getElementById("loginEmail").value = email;
    document.getElementById("loginPassword").value = "";
    showAuthTab("login", "Account created successfully. Please log in.");
  });

  document.getElementById("loginForm").addEventListener("submit", event => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    data.accounts = data.accounts || [];
    const account = data.accounts.find(item => item.email === email && item.password === password);

    if (!account) {
      showAuthTab("login", "Email or password is incorrect.");
      return;
    }

    data.user = { name: account.name, email: account.email };
    saveData();
    renderAuth();
    renderUser();
  });

  document.getElementById("logoutButton").addEventListener("click", () => {
    data.user = null;
    saveData();
    renderAuth();
    showAuthTab("login");
  });

  document.getElementById("mobileMenu").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));

  document.querySelectorAll("#quickSymptoms button").forEach(button => {
    button.addEventListener("click", () => {
      button.classList.toggle("selected");
      const selected = [...document.querySelectorAll("#quickSymptoms button.selected")].map(item => item.dataset.symptom);
      data.symptoms = [...new Map([...(data.symptoms || []), ...selected].map(value => [value, value])).keys()];
      saveData();
      document.getElementById("quickLogMessage").textContent = selected.length ? "Saved to today's symptoms." : "";
    });
  });

  document.getElementById("previousMonth").addEventListener("click", () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
    renderCycleCalendar();
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
    renderCycleCalendar();
  });

  const modal = document.getElementById("periodModal");
  document.getElementById("openPeriodModal").addEventListener("click", () => modal.showModal());
  document.getElementById("closePeriodModal").addEventListener("click", () => modal.close());
  document.getElementById("cancelPeriodModal").addEventListener("click", () => modal.close());
  document.getElementById("periodStart").value = dateInputValue(new Date());
  document.getElementById("periodForm").addEventListener("submit", event => {
    event.preventDefault();
    const start = document.getElementById("periodStart").value;
    const end = document.getElementById("periodEnd").value || start;
    if (parseDate(end) < parseDate(start)) return;
    const symptoms = [...document.querySelectorAll("#periodForm input[type='checkbox']:checked")].map(input => input.value);
    data.cycles.push({ start, end, symptoms });
    data.cycles.sort((a, b) => parseDate(b.start) - parseDate(a.start));
    saveData();
    modal.close();
    renderCycleCalendar();
    renderCycleHistory();
    renderDashboard();
  });

  document.querySelectorAll("[data-pregnancy-tab]").forEach(tab => {
    tab.addEventListener("click", () => {
      const selected = tab.dataset.pregnancyTab;
      document.querySelectorAll("[data-pregnancy-tab]").forEach(item => {
        const isActive = item === tab;
        item.classList.toggle("active", isActive);
        item.setAttribute("aria-selected", String(isActive));
      });
      document.getElementById("weeklyGuide").classList.toggle("hidden", selected !== "weekly");
      document.getElementById("monthlyGuide").classList.toggle("hidden", selected !== "monthly");
    });
  });

  document.getElementById("pregnancyWeek").addEventListener("change", event => {
    data.pregnancyWeek = Number(event.target.value);
    saveData();
    renderPregnancy();
  });
  document.getElementById("pregnancyMonth").addEventListener("change", event => {
    data.pregnancyMonth = Number(event.target.value);
    saveData();
    renderMonthlyPregnancy();
  });

  const appointmentModal = document.getElementById("appointmentModal");
  const appointmentType = document.getElementById("appointmentTitle");
  const customAppointmentTypeField = document.getElementById("customAppointmentTypeField");
  const customAppointmentTitle = document.getElementById("customAppointmentTitle");
  const updateCustomAppointmentType = () => {
    const isOther = appointmentType.value === "Other";
    customAppointmentTypeField.classList.toggle("hidden", !isOther);
    customAppointmentTitle.required = isOther;
    if (!isOther) customAppointmentTitle.value = "";
  };
  appointmentType.addEventListener("change", updateCustomAppointmentType);
  updateCustomAppointmentType();
  document.getElementById("openAppointmentModal").addEventListener("click", () => appointmentModal.showModal());
  document.getElementById("closeAppointmentModal").addEventListener("click", () => appointmentModal.close());
  document.getElementById("cancelAppointmentModal").addEventListener("click", () => appointmentModal.close());
  document.getElementById("appointmentDate").min = dateInputValue(new Date());
  document.getElementById("appointmentForm").addEventListener("submit", event => {
    event.preventDefault();
    const appointment = {
      id: `appointment-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: appointmentType.value === "Other" ? customAppointmentTitle.value.trim() : appointmentType.value,
      date: document.getElementById("appointmentDate").value,
      time: document.getElementById("appointmentTime").value,
      clinic: document.getElementById("appointmentClinic").value.trim(),
      clinician: document.getElementById("appointmentClinician").value.trim(),
      notes: document.getElementById("appointmentNotes").value.trim(),
      status: "scheduled"
    };
    if (!appointment.title || !appointment.date) return;
    data.appointments.push(appointment);
    saveData();
    event.currentTarget.reset();
    updateCustomAppointmentType();
    appointmentModal.close();
    renderAppointments();
  });
  document.getElementById("appointmentList").addEventListener("click", event => {
    const button = event.target.closest("[data-appointment-action]");
    if (!button) return;
    const appointment = data.appointments.find(item => item.id === button.dataset.appointmentId);
    if (!appointment) return;
    if (button.dataset.appointmentAction === "complete") appointment.status = "completed";
    if (button.dataset.appointmentAction === "remove") {
      data.appointments = data.appointments.filter(item => item.id !== appointment.id);
    }
    saveData();
    renderAppointments();
  });

  document.getElementById("profileForm").addEventListener("submit", event => {
    event.preventDefault();
    data.user = {
      ...data.user,
      name: document.getElementById("profileNameInput").value.trim(),
      email: document.getElementById("profileEmailInput").value.trim(),
      dob: document.getElementById("profileDobInput").value,
      blood: document.getElementById("profileBloodInput").value
    };
    saveData();
    renderUser();
    document.getElementById("profileSavedMessage").textContent = "Profile changes saved.";
  });
}

function init() {
  setupEvents();
  renderUser();
  renderAuth();
  renderDashboard();
  renderCycleCalendar();
  renderCycleHistory();
  renderPregnancy();
  renderAppointments();
  setView("dashboard");
}

init();
