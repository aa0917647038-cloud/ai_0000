const initialHostesses = [
  {
    id: "mika",
    name: "Mika",
    status: "active",
    room: "A8 包廂",
    start: "21:20",
    remaining: 38,
    note: "VIP 指定，先不要移動"
  },
  {
    id: "nana",
    name: "Nana",
    status: "standby",
    room: "待命區",
    start: "—",
    remaining: 0,
    note: "可安排新台"
  },
  {
    id: "yuki",
    name: "Yuki",
    status: "locked",
    room: "休息室",
    start: "—",
    remaining: 0,
    note: "鎖台：休息 15 分鐘"
  },
  {
    id: "luna",
    name: "Luna",
    status: "makeup",
    room: "B3 包廂",
    start: "21:45",
    remaining: 22,
    note: "補台，等經理確認續台"
  }
];

const statusMeta = {
  standby: { label: "待命", className: "status-standby" },
  active: { label: "上台中", className: "status-active" },
  locked: { label: "鎖台", className: "status-locked" },
  makeup: { label: "補台中", className: "status-makeup" }
};

const rooms = ["A1 包廂", "A8 包廂", "B3 包廂", "C6 包廂", "VIP 1 包廂", "VIP 2 包廂"];
let hostesses = structuredClone(initialHostesses);
let currentManagerId = hostesses[0].id;
let currentSelfId = hostesses[0].id;
let logItems = ["Demo 已載入：經理可操作，小姐端僅同步查看。"];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function nowTime() {
  return new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}

function getHostess(id) {
  return hostesses.find((hostess) => hostess.id === id);
}

function fillSelect(select, selectedId) {
  select.innerHTML = hostesses
    .map((hostess) => `<option value="${hostess.id}" ${hostess.id === selectedId ? "selected" : ""}>${hostess.name}</option>`)
    .join("");
}

function applyPill(element, status) {
  const meta = statusMeta[status];
  element.className = `status-pill ${meta.className}`;
  element.textContent = meta.label;
}

function formatRemaining(hostess) {
  if (hostess.status === "standby") return "等待安排";
  if (hostess.status === "locked") return "鎖定中";
  return `${hostess.remaining} 分鐘`;
}

function renderManager() {
  const hostess = getHostess(currentManagerId);
  $("#manager-hostess-name").textContent = hostess.name;
  applyPill($("#manager-status-pill"), hostess.status);
  $("#manager-room").textContent = hostess.room;
  $("#manager-start").textContent = hostess.start;
  $("#manager-remaining").textContent = formatRemaining(hostess);
  $("#manager-note").textContent = hostess.note;

  $("#summary-active").textContent = hostesses.filter((item) => item.status === "active" || item.status === "makeup").length;
  $("#summary-locked").textContent = hostesses.filter((item) => item.status === "locked").length;
  $("#summary-standby").textContent = hostesses.filter((item) => item.status === "standby").length;

  $("#log-list").innerHTML = logItems.map((item) => `<li>${item}</li>`).join("");
  updateButtonStates(hostess);
}

function renderHostess() {
  const hostess = getHostess(currentSelfId);
  $("#self-name").textContent = hostess.name;
  applyPill($("#self-status-pill"), hostess.status);
  $("#self-room").textContent = hostess.room;
  $("#self-session").textContent = hostess.start === "—" ? "尚未開始" : `${hostess.start} 開始`;
  $("#self-remaining").textContent = formatRemaining(hostess);
  $("#self-note").textContent = hostess.note;
}

function updateButtonStates(hostess) {
  const buttons = Object.fromEntries($$("[data-action]").map((button) => [button.dataset.action, button]));
  Object.values(buttons).forEach((button) => { button.disabled = false; });

  if (hostess.status === "locked") {
    ["open", "makeup", "extend", "move", "checkout", "lock"].forEach((action) => { buttons[action].disabled = true; });
  } else {
    buttons.unlock.disabled = true;
  }

  if (hostess.status === "standby") {
    ["extend", "move", "checkout"].forEach((action) => { buttons[action].disabled = true; });
  }
}

function renderAll() {
  fillSelect($("#hostess-select"), currentManagerId);
  fillSelect($("#hostess-self-select"), currentSelfId);
  renderManager();
  renderHostess();
}

function addLog(message) {
  logItems.unshift(`${nowTime()} · ${message}`);
  logItems = logItems.slice(0, 6);
}

function toast(message) {
  const toastElement = $("#toast");
  toastElement.textContent = message;
  toastElement.classList.add("show");
  window.clearTimeout(toastElement.hideTimer);
  toastElement.hideTimer = window.setTimeout(() => toastElement.classList.remove("show"), 1800);
}

function nextRoom(currentRoom) {
  const availableRooms = rooms.filter((room) => room !== currentRoom);
  return availableRooms[Math.floor(Math.random() * availableRooms.length)];
}

function performAction(action) {
  const hostess = getHostess(currentManagerId);
  const actionText = {
    open: "開台",
    makeup: "補台",
    extend: "續台",
    move: "移包廂",
    checkout: "下台",
    lock: "鎖台",
    unlock: "解除鎖台"
  }[action];

  if (action === "open") {
    hostess.status = "active";
    hostess.room = nextRoom(hostess.room);
    hostess.start = nowTime();
    hostess.remaining = 60;
    hostess.note = "新開台，請留意時間";
  }

  if (action === "makeup") {
    hostess.status = "makeup";
    hostess.room = nextRoom(hostess.room);
    hostess.start = nowTime();
    hostess.remaining = 30;
    hostess.note = "補台中，需經理追蹤是否續台";
  }

  if (action === "extend") {
    hostess.status = "active";
    hostess.remaining += 30;
    hostess.note = "已續台 +30 分鐘";
  }

  if (action === "move") {
    const oldRoom = hostess.room;
    hostess.room = nextRoom(hostess.room);
    hostess.note = `已由 ${oldRoom} 移至 ${hostess.room}`;
  }

  if (action === "checkout") {
    hostess.status = "standby";
    hostess.room = "待命區";
    hostess.start = "—";
    hostess.remaining = 0;
    hostess.note = "已下台，可重新安排";
  }

  if (action === "lock") {
    hostess.status = "locked";
    hostess.room = hostess.room === "待命區" ? "休息室" : hostess.room;
    hostess.note = "鎖台中：暫不可調度";
  }

  if (action === "unlock") {
    hostess.status = "standby";
    hostess.room = "待命區";
    hostess.start = "—";
    hostess.remaining = 0;
    hostess.note = "已解除鎖台，可安排新台";
  }

  addLog(`${actionText}：${hostess.name} → ${statusMeta[hostess.status].label} / ${hostess.room}`);
  toast(`已完成：${actionText}`);
  renderAll();
}

function bindEvents() {
  $$(".role-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".role-tab").forEach((item) => {
        item.classList.toggle("active", item === tab);
        item.setAttribute("aria-selected", item === tab ? "true" : "false");
      });
      $$(".screen-panel").forEach((panel) => panel.classList.remove("active"));
      $(`#${tab.dataset.view}-view`).classList.add("active");
    });
  });

  $("#hostess-select").addEventListener("change", (event) => {
    currentManagerId = event.target.value;
    renderManager();
  });

  $("#hostess-self-select").addEventListener("change", (event) => {
    currentSelfId = event.target.value;
    renderHostess();
  });

  $$("[data-action]").forEach((button) => {
    button.addEventListener("click", () => performAction(button.dataset.action));
  });

  $("#reset-demo").addEventListener("click", () => {
    hostesses = structuredClone(initialHostesses);
    currentManagerId = hostesses[0].id;
    currentSelfId = hostesses[0].id;
    logItems = ["Demo 已重置：回到初始展示資料。"];
    toast("Demo 已重置");
    renderAll();
  });
}

bindEvents();
renderAll();
