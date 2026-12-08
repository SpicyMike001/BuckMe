const state = Object.assign(
  {
    name: "",
    goals: [],
    activity: [],
    made: 0,
    reached: 0,
    dark: false,
    currency: "USD",
    format: "code",
    pfp: "",
    language: "en",
  },
  JSON.parse(localStorage.getItem("buckme-state")) || {},
);
let pendingDelete = null,
  pendingEdit = null,
  editing = false;
const dict = {
  en: {
    shared: "Your savings",
    buck: "Buck Yourself",
    goals: "Goals",
    newGoal: "New goal",
    create: "Create a goal",
    goalName: "Goal name",
    target: "Target amount",
    starting: "Starting amount",
    midpoints: "Mid-points (optional)",
    midHelp: "Enter amounts separated by commas.",
    activity: "Activity",
    pfpHelp: "Tap your profile picture to upload a custom one.",
    editProfile: "Edit profile",
    saveProfile: "Save profile",
    cost: "Cost of all transactions",
    reached: "Goals reached",
    made: "Goals made",
    active: "Active goals",
    settings: "Settings",
    currency: "Currency",
    format: "Currency format",
    dark: "Dark mode",
    language: "Change language",
    clearTransactions: "Clear transaction history",
    clearStats: "Clear stats",
    home: "Home",
    profile: "Profile",
    chooseGoal: "Choose where to add your money.",
    goal: "Goal",
    amount: "Amount",
    cancel: "Cancel",
    add: "Add money",
    removeGoal: "Remove this goal?",
    keep: "Keep goal",
    remove: "Remove",
    editGoal: "Edit goal",
    save: "Save",
    edit: "Edit",
    next: "to next milestone",
    reachedGoal: "Goal reached",
  },
  hu: {
    shared: "Megtakarításaid",
    buck: "Adj hozzá pénzt",
    goals: "Célok",
    newGoal: "Új cél",
    create: "Cél létrehozása",
    goalName: "Cél neve",
    target: "Célösszeg",
    starting: "Kezdő összeg",
    midpoints: "Köztes mérföldkövek",
    midHelp: "Összegek vesszővel elválasztva.",
    activity: "Aktivitás",
    pfpHelp: "Koppints a profilképre feltöltéshez.",
    editProfile: "Profil szerkesztése",
    saveProfile: "Profil mentése",
    cost: "Tranzakciók összege",
    reached: "Elért célok",
    made: "Létrehozott célok",
    active: "Aktív célok",
    settings: "Beállítások",
    currency: "Pénznem",
    format: "Pénznem formátuma",
    dark: "Sötét mód",
    language: "Nyelv váltása",
    clearTransactions: "Tranzakciós előzmények törlése",
    clearStats: "Statisztikák törlése",
    home: "Kezdőlap",
    profile: "Profil",
    chooseGoal: "Válaszd ki, melyik célhoz adod.",
    goal: "Cél",
    amount: "Összeg",
    cancel: "Mégse",
    add: "Pénz hozzáadása",
    removeGoal: "Törlöd ezt a célt?",
    keep: "Megtartás",
    remove: "Törlés",
    editGoal: "Cél szerkesztése",
    save: "Mentés",
    edit: "Szerkesztés",
    next: "a következő mérföldkőig",
    reachedGoal: "Cél elérve",
  },
};
const t = (k) => dict[state.language][k] || k,
  save = () => localStorage.setItem("buckme-state", JSON.stringify(state)),
  money = (v) =>
    new Intl.NumberFormat(state.language === "hu" ? "hu-HU" : "en-US", {
      style: "currency",
      currency: state.currency,
      currencyDisplay: state.format,
    }).format(v || 0),
  esc = (t) => {
    const e = document.createElement("span");
    e.textContent = t;
    return e.innerHTML;
  };
function points(g) {
  return [
    ...new Set(
      (g.midpoints?.length
        ? g.midpoints
        : [g.target * 0.25, g.target * 0.5, g.target * 0.75, g.target]
      )
        .concat(g.target)
        .map(Number),
    ),
  ]
    .filter((x) => x > 0 && x <= g.target)
    .sort((a, b) => a - b);
}
function showView(n) {
  document
    .querySelectorAll(".view")
    .forEach((v) => v.classList.toggle("active", v.id === n + "View"));
  document
    .querySelectorAll(".nav-item")
    .forEach((i) => i.classList.toggle("active", i.dataset.view === n));
  showBuckForm.hidden = n !== "home";
  render();
}
function card(g, a) {
  const ps = points(g),
    next = ps.find((x) => x > g.amount),
    prev = [0, ...ps.filter((x) => x <= g.amount)].at(-1),
    pct = next ? Math.min(100, ((g.amount - prev) / (next - prev)) * 100) : 100,
    dots = ps
      .map((x) => '<i class="' + (g.amount >= x ? "reached" : "") + '"></i>')
      .join(""),
    copy = next ? money(next - g.amount) + " " + t("next") : t("reachedGoal");
  return (
    '<article class="goal-card"><div class="goal-meta"><span class="goal-amount">' +
    money(g.amount) +
    "</span></div><h2>" +
    esc(g.name) +
    '</h2><div class="midpoints">' +
    dots +
    '</div><div class="progress"><span style="width:' +
    pct +
    '%"></span></div><div class="goal-meta"><span>' +
    copy +
    "</span><span>" +
    Math.round(pct) +
    "%</span></div>" +
    (a
      ? '<div class="goal-actions"><button class="secondary" data-edit="' +
        g.id +
        '">' +
        t("edit") +
        '</button><button class="danger" data-remove="' +
        g.id +
        '">' +
        t("remove") +
        "</button></div>"
      : "") +
    "</article>"
  );
}
function avatar(el) {
  el.innerHTML = state.pfp
    ? '<img src="' + state.pfp + '" alt="Profile picture">'
    : (state.name || "U")[0].toUpperCase();
}
function translate() {
  document.documentElement.lang = state.language;
  document.querySelectorAll("[data-t]").forEach((e) => {
    const key = e.dataset.t;
    if (e.tagName === "BUTTON" && e.querySelector("span"))
      e.querySelector("span").textContent = t(key);
    else e.textContent = t(key);
  });
  if (!editing) editProfile.textContent = t("editProfile");
  currencyFormat.textContent =
    state.format === "code"
      ? state.currency
      : money(0).replace(/[0-9.,\s]/g, "") || state.currency;
}
function render() {
  translate();
  homeGoals.innerHTML = state.goals.length
    ? state.goals.map((g) => card(g, false)).join("")
    : '<div class="empty">' + t("create") + "</div>";
  goalsList.innerHTML = state.goals.length
    ? state.goals.map((g) => card(g, true)).join("")
    : '<div class="empty">' + t("create") + "</div>";
  buckGoal.innerHTML =
    state.goals
      .map((g) => '<option value="' + g.id + '">' + esc(g.name) + "</option>")
      .join("") || '<option value="">' + t("create") + "</option>";
  activityList.innerHTML = state.activity.length
    ? state.activity
        .map(
          (a) =>
            '<div class="activity-item"><div class="activity-icon">+</div><div><p>' +
            esc(a.name) +
            "</p><small>" +
            a.date +
            '</small></div><div class="activity-cost">' +
            money(a.amount) +
            "</div></div>",
        )
        .join("")
    : '<div class="empty">' + t("activity") + "</div>";
  const total = state.activity.reduce((s, a) => s + a.amount, 0);
  if (!editing) profileName.textContent = state.name || "Your name";
  avatar(profileInitial);
  avatar(profileShortcut);
  totalCost.textContent = money(total);
  goalsReached.textContent = state.reached;
  goalsMade.textContent = state.made;
  activeGoals.textContent = state.goals.length;
  currency.value = state.currency;
  document.body.classList.toggle("dark", state.dark);
}
function add(id, a) {
  const g = state.goals.find((x) => x.id === id);
  if (!g || a <= 0) return false;
  const done = g.amount >= g.target;
  g.amount += a;
  if (!done && g.amount >= g.target) state.reached++;
  state.activity.unshift({
    name: "Added to " + g.name,
    amount: a,
    date: new Date().toLocaleDateString(),
  });
  save();
  render();
  return true;
}
document
  .querySelectorAll(".nav-item")
  .forEach((i) => (i.onclick = () => showView(i.dataset.view)));
profileShortcut.onclick = () => showView("profile");
showGoalForm.onclick = () => (goalForm.hidden = !goalForm.hidden);
goalForm.onsubmit = (e) => {
  e.preventDefault();
  const n = goalName.value.trim(),
    target = Number(goalTarget.value),
    amount = Number(goalStarting.value),
    midpoints = goalMidpoints.value
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((x) => x > 0 && x < target)
      .sort((a, b) => a - b);
  if (!n || !target || amount < 0) return;
  state.goals.push({
    id: crypto.randomUUID(),
    name: n,
    target,
    amount,
    midpoints: [...new Set(midpoints)],
  });
  state.made++;
  if (amount >= target) state.reached++;
  save();
  e.target.reset();
  e.target.hidden = true;
  render();
};
goalsList.onclick = (e) => {
  const id = e.target.dataset.edit || e.target.dataset.remove;
  if (!id) return;
  const g = state.goals.find((x) => x.id === id);
  if (e.target.dataset.edit) {
    pendingEdit = g;
    editGoalName.value = g.name;
    editGoalTarget.value = g.target;
    editGoalMidpoints.value = (g.midpoints || []).join(", ");
    editGoalOverlay.hidden = false;
    return;
  }
  pendingDelete = id;
  deleteMessage.textContent = 'Remove "' + g.name + '"?';
  deleteOverlay.hidden = false;
};
cancelDelete.onclick = () => (deleteOverlay.hidden = true);
confirmDelete.onclick = () => {
  state.goals = state.goals.filter((x) => x.id !== pendingDelete);
  pendingDelete = null;
  save();
  deleteOverlay.hidden = true;
  render();
};
cancelEditGoal.onclick = () => (editGoalOverlay.hidden = true);
editGoalForm.onsubmit = (e) => {
  e.preventDefault();
  const target = Number(editGoalTarget.value),
    m = editGoalMidpoints.value
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((x) => x > 0 && x < target)
      .sort((a, b) => a - b);
  if (!pendingEdit || !target) return;
  pendingEdit.name = editGoalName.value.trim() || pendingEdit.name;
  pendingEdit.target = target;
  pendingEdit.midpoints = [...new Set(m)];
  save();
  editGoalOverlay.hidden = true;
  render();
};
showBuckForm.onclick = () => {
  if (!state.goals.length) {
    showView("goals");
    goalForm.hidden = false;
  } else buckOverlay.hidden = false;
};
cancelBuck.onclick = () => (buckOverlay.hidden = true);
buckForm.onsubmit = (e) => {
  e.preventDefault();
  if (add(buckGoal.value, Number(buckAmount.value))) {
    e.target.reset();
    buckOverlay.hidden = true;
  }
};
editProfile.onclick = () => {
  if (!editing) {
    editing = true;
    profileCard.classList.add("editing");
    profileName.contentEditable = "true";
    profileName.focus();
    editProfile.textContent = t("saveProfile");
    return;
  }
  state.name = profileName.textContent.trim() || "Your name";
  editing = false;
  profileCard.classList.remove("editing");
  profileName.contentEditable = "false";
  save();
  render();
};
profileName.onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    editProfile.click();
  }
};
darkMode.onclick = () => {
  state.dark = !state.dark;
  save();
  render();
};
currency.onchange = () => {
  state.currency = currency.value;
  save();
  render();
};
currencyFormat.onclick = () => {
  state.format = state.format === "code" ? "symbol" : "code";
  save();
  render();
};
changeLanguage.onclick = () => {
  state.language = state.language === "en" ? "hu" : "en";
  save();
  render();
};
clearTransactions.onclick = () => {
  if (confirm("Clear all transaction history?")) {
    state.activity = [];
    save();
    render();
  }
};
clearStats.onclick = () => {
  if (confirm("Reset goals made and reached?")) {
    state.made = 0;
    state.reached = 0;
    save();
    render();
  }
};
pfpButton.onclick = () => pfpInput.click();
pfpInput.onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      c.getContext("2d").drawImage(im, 0, 0, 512, 512);
      state.pfp = c.toDataURL("image/jpeg", 0.9);
      save();
      render();
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
};
render();
window.addEventListener("load", () => {
  state.locale = state.locale || (state.language === "hu" ? "hu-HU" : "en-US");
  state.language = state.locale.startsWith("hu") ? "hu" : "en";
  document.documentElement.lang = state.locale;
  save();
  changeLanguage.onclick = () => {
    state.locale = state.locale === "en-US" ? "hu-HU" : "en-US";
    state.language = state.locale.startsWith("hu") ? "hu" : "en";
    document.documentElement.lang = state.locale;
    save();
    render();
  };
  render();
});
window.addEventListener("load", () => {
  Object.assign(dict, window.BUCKME_LOCALES || {});
  const localeOptions = [
    ["en-US", "English (US)"],
    ["hu-HU", "Magyar"],
    ["de-DE", "Deutsch"],
  ];
  state.locale = localeOptions.some(([value]) => value === state.locale)
    ? state.locale
    : "en-US";
  state.language = state.locale.slice(0, 2);
  const dropdown = document.createElement("select");
  dropdown.id = "localeSelector";
  dropdown.className = "secondary";
  dropdown.setAttribute("aria-label", "Language");
  dropdown.innerHTML = localeOptions
    .map(
      ([value, label]) =>
        '<option value="' + value + '">' + label + "</option>",
    )
    .join("");
  dropdown.value = state.locale;
  changeLanguage.replaceWith(dropdown);
  dropdown.addEventListener("change", () => {
    state.locale = dropdown.value;
    state.language = state.locale.slice(0, 2);
    document.documentElement.lang = state.locale;
    save();
    render();
  });
  save();
  render();
});
