(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const statuses = ["new", "in progress", "confirmed", "cancelled"];
  const statusLabels = { "new": "Новая", "in progress": "В работе", "confirmed": "Подтверждена", "cancelled": "Отменена" };
  let requests = [];
  let tours = [];

  async function api(url, method = "GET", data) {
    const response = await fetch(url, {
      method,
      headers: { "x-admin-key": $("key").value, "Content-Type": "application/json" },
      body: data ? JSON.stringify(data) : undefined
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Ошибка сервера");
    return result;
  }

  function toast(message, type = "success") {
    const element = $("toast");
    element.textContent = message;
    element.className = `toast show ${type}`;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => element.className = "toast", 3200);
  }

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
  }

  function formatDate(value) {
    if (!value) return "—";
    return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  }

  function setView(view) {
    document.querySelectorAll(".view").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
    $(`${view}View`).classList.add("active");
    const titles = { dashboard: "Обзор", requests: "Заявки", tours: "Туры" };
    $("pageTitle").textContent = titles[view];
    document.querySelector(".sidebar").classList.remove("open");
  }

  function renderStats() {
    $("totalRequests").textContent = requests.length;
    $("newRequests").textContent = requests.filter((item) => item.status === "new").length;
    $("confirmedRequests").textContent = requests.filter((item) => item.status === "confirmed").length;
    $("tourCount").textContent = tours.length;
    $("navRequestCount").textContent = requests.filter((item) => item.status === "new").length;
  }

  function renderRecentRequests() {
    const recent = [...requests].reverse().slice(0, 5);
    $("recentRequests").innerHTML = recent.length ? recent.map((item) => `
      <article class="request-row">
        <div class="request-avatar">${escapeHtml(item.name).slice(0, 1).toUpperCase()}</div>
        <div class="request-copy"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.item)}</span></div>
        <span class="status-badge ${item.status}">${statusLabels[item.status] || item.status}</span>
        <time>${formatDate(item.created)}</time>
      </article>
    `).join("") : '<div class="empty-state">Заявок пока нет</div>';
  }

  function renderMiniTours() {
    $("miniTours").innerHTML = tours.slice(0, 5).map((tour) => `
      <article class="mini-tour"><div><strong>${escapeHtml(tour[0])}</strong><span>${escapeHtml(tour[1])} · ${tour[3]} дн.</span></div><b>$${Number(tour[4]).toLocaleString("ru-RU")}</b></article>
    `).join("") || '<div class="empty-state">Туров пока нет</div>';
  }

  function renderRequestsTable() {
    const search = $("requestSearch").value.trim().toLowerCase();
    const status = $("statusFilter").value;
    const filtered = [...requests].reverse().filter((item) => {
      const matchesSearch = !search || `${item.name} ${item.contact} ${item.item}`.toLowerCase().includes(search);
      return matchesSearch && (status === "all" || item.status === status);
    });
    $("requestsEmpty").hidden = filtered.length > 0;
    $("requestsTable").innerHTML = filtered.map((item) => `
      <tr>
        <td><strong>${escapeHtml(item.item)}</strong></td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.contact)}</td>
        <td>${escapeHtml(item.date || "—")}<span class="cell-sub">${item.guests} гостей</span></td>
        <td><select class="status-select ${item.status}" data-request-status="${item.id}" aria-label="Статус заявки">${statuses.map((value) => `<option value="${value}" ${item.status === value ? "selected" : ""}>${statusLabels[value]}</option>`).join("")}</select></td>
        <td><time>${formatDate(item.created)}</time></td>
      </tr>
    `).join("");
  }

  function renderTours() {
    const search = $("tourSearch").value.trim().toLowerCase();
    const filtered = tours.map((tour, index) => ({ tour, index })).filter(({ tour }) => !search || `${tour[0]} ${tour[1]} ${tour[2]}`.toLowerCase().includes(search));
    $("tourGrid").innerHTML = filtered.map(({ tour, index }) => `
      <article class="tour-card">
        <div class="tour-card-top"><span class="difficulty ${String(tour[5]).toLowerCase()}">${escapeHtml(tour[5])}</span><button class="card-menu" type="button" data-edit-tour="${index}" aria-label="Редактировать">⋯</button></div>
        <h3>${escapeHtml(tour[0])}</h3>
        <p>${escapeHtml(tour[1])} · ${escapeHtml(tour[2])}</p>
        <div class="tour-card-footer"><span><b>${tour[3]}</b> дн.</span><strong>$${Number(tour[4]).toLocaleString("ru-RU")}</strong></div>
        <div class="tour-card-actions"><button type="button" data-edit-tour="${index}">Редактировать</button><button type="button" class="delete-button" data-delete-tour="${index}">Удалить</button></div>
      </article>
    `).join("");
  }

  async function loadData() {
    try {
      requests = await api("/api/requests");
      tours = await api("/api/tours");
      $("loginScreen").hidden = true;
      $("adminShell").hidden = false;
      $("key").removeAttribute("required");
      renderStats();
      renderRecentRequests();
      renderMiniTours();
      renderRequestsTable();
      renderTours();
      sessionStorage.setItem("travel_admin_key", $("key").value);
    } catch (error) {
      $("loginError").textContent = error.message === "Недействительный ключ" ? "Неверный ключ доступа" : error.message;
      toast("Не удалось открыть панель", "error");
    }
  }

  async function updateRequestStatus(id, status) {
    try {
      await api(`/api/requests/${id}`, "PATCH", { status });
      const item = requests.find((request) => request.id === id);
      if (item) item.status = status;
      renderStats();
      renderRecentRequests();
      renderRequestsTable();
      toast("Статус заявки обновлен");
    } catch (error) {
      toast(error.message, "error");
    }
  }

  function openTourDialog(index = null) {
    $("tourError").textContent = "";
    $("tourIndex").value = index === null ? "" : String(index);
    $("tourDialogTitle").textContent = index === null ? "Новый тур" : "Редактировать тур";
    if (index === null) {
      $("tourForm").reset();
      $("tourDifficulty").value = "Moderate";
    } else {
      const tour = tours[index];
      $("tourName").value = tour[0];
      $("tourRegion").value = tour[1];
      $("tourActivity").value = tour[2];
      $("tourDays").value = tour[3];
      $("tourPrice").value = tour[4];
      $("tourDifficulty").value = tour[5];
    }
    $("tourDialog").showModal();
  }

  async function saveTours(nextTours) {
    await api("/api/tours", "PUT", nextTours);
  }

  $("loginForm").addEventListener("submit", (event) => { event.preventDefault(); loadData(); });
  $("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("travel_admin_key");
    $("key").value = "";
    $("adminShell").hidden = true;
    $("loginScreen").hidden = false;
  });
  $("menuButton").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));
  document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  document.querySelectorAll("[data-view-link]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.viewLink)));
  $("requestSearch").addEventListener("input", renderRequestsTable);
  $("statusFilter").addEventListener("change", renderRequestsTable);
  $("tourSearch").addEventListener("input", renderTours);
  $("requestsTable").addEventListener("change", (event) => {
    if (event.target.matches("[data-request-status]")) updateRequestStatus(Number(event.target.dataset.requestStatus), event.target.value);
  });
  $("addTourButton").addEventListener("click", () => openTourDialog());
  $("closeTourDialog").addEventListener("click", () => $("tourDialog").close());
  $("cancelTourDialog").addEventListener("click", () => $("tourDialog").close());
  $("tourDialog").addEventListener("click", (event) => { if (event.target === $("tourDialog")) $("tourDialog").close(); });

  document.addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit-tour]");
    const remove = event.target.closest("[data-delete-tour]");
    if (edit) openTourDialog(Number(edit.dataset.editTour));
    if (remove) {
      const index = Number(remove.dataset.deleteTour);
      if (!confirm(`Удалить тур «${tours[index][0]}»?`)) return;
      const nextTours = tours.filter((_, tourIndex) => tourIndex !== index);
      try { await saveTours(nextTours); tours = nextTours; renderStats(); renderMiniTours(); renderTours(); toast("Тур удален"); }
      catch (error) { toast(error.message, "error"); }
    }
  });

  $("tourForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const indexValue = $("tourIndex").value;
    const tour = [$("tourName").value.trim(), $("tourRegion").value.trim(), $("tourActivity").value.trim(), Number($("tourDays").value), Number($("tourPrice").value), $("tourDifficulty").value];
    if (!tour[0] || !tour[1] || !tour[2] || tour[3] < 1 || tour[4] < 0) {
      $("tourError").textContent = "Заполните все поля корректно";
      return;
    }
    const nextTours = [...tours];
    if (indexValue === "") nextTours.push(tour); else nextTours[Number(indexValue)] = tour;
    try {
      await saveTours(nextTours);
      tours = nextTours;
      renderStats();
      renderMiniTours();
      renderTours();
      $("tourDialog").close();
      toast(indexValue === "" ? "Тур добавлен" : "Тур обновлен");
    } catch (error) {
      $("tourError").textContent = error.message;
    }
  });

  const savedKey = sessionStorage.getItem("travel_admin_key");
  if (savedKey) $("key").value = savedKey;
})();
