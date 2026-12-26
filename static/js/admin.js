/* Админ-панель Kyrgyzstan Travel — управление всем сайтом */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const statuses = ["new", "in progress", "confirmed", "cancelled"];
  const statusLabels = { "new": "Новая", "in progress": "В работе", "confirmed": "Подтверждена", "cancelled": "Отменена" };
  const titles = {
    dashboard: "Обзор", requests: "Заявки", tours: "Туры",
    places: "Места", regions: "Области", content: "Контент и фото",
  };
  const settingFields = [
    ["site_title", "Название сайта"], ["badge", "Плашка на главной"],
    ["hero_title", "Заголовок героя"], ["hero_sub", "Подзаголовок героя"],
    ["hero_image", "Фото героя (адрес)"], ["about", "О проекте"],
    ["contact_phone", "Телефон"], ["contact_email", "Email"],
    ["footer_note", "Подпись внизу"],
  ];

  let requests = [];
  let site = { settings: {}, places: [], regions: [], tours: [], itineraries: [], services: [], faq: [] };
  let library = [];
  let picked = [];
  let pickerTarget = null;
  let showingLibrary = "all";

  async function api(url, method = "GET", data) {
    const response = await fetch(url, {
      method,
      headers: { "x-admin-key": $("key").value, "Content-Type": "application/json" },
      body: data ? JSON.stringify(data) : undefined,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Ошибка сервера");
    return result;
  }

  function toast(message, type = "success") {
    const element = $("toast");
    element.textContent = message;
    element.className = `toast show ${type}`;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => { element.className = "toast"; }, 3200);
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

  function firstPhoto(item) {
    return (item && (item.image || (item.images && item.images[0]))) || "";
  }

  // --- лёгкий режим анимаций ---
  const savedLite = localStorage.getItem("kt_admin_lite");
  const lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
                 (navigator.deviceMemory && navigator.deviceMemory <= 2);
  let lite = savedLite === "1" || (savedLite === null && (lowEnd || matchMedia("(prefers-reduced-motion: reduce)").matches));
  function applyLite() {
    document.body.classList.toggle("lite", lite);
    $("motionToggle").classList.toggle("is-lite", lite);
    $("motionToggle").setAttribute("aria-pressed", String(lite));
    $("motionToggle").title = lite ? "Включить мягкие анимации" : "Лёгкий режим (без анимаций)";
  }
  applyLite();

  function setView(view) {
    document.querySelectorAll(".view").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
    $(`${view}View`).classList.add("active");
    $("pageTitle").textContent = titles[view] || view;
    document.querySelector(".sidebar").classList.remove("open");
    if (view === "content") renderContent();
  }

  function renderStats() {
    $("totalRequests").textContent = requests.length;
    $("newRequests").textContent = requests.filter((item) => item.status === "new").length;
    $("confirmedRequests").textContent = requests.filter((item) => item.status === "confirmed").length;
    $("tourCount").textContent = site.tours.length;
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
    $("miniTours").innerHTML = site.tours.slice(0, 5).map((tour) => `
      <article class="mini-tour"><div><strong>${escapeHtml(tour.name)}</strong><span>${escapeHtml(tour.region)} · ${tour.days} дн.</span></div><b>$${Number(tour.price).toLocaleString("ru-RU")}</b></article>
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
    const filtered = site.tours.map((tour, index) => ({ tour, index }))
      .filter(({ tour }) => !search || `${tour.name} ${tour.region} ${tour.activity}`.toLowerCase().includes(search));
    $("tourGrid").innerHTML = filtered.map(({ tour, index }) => `
      <article class="tour-card">
        ${firstPhoto(tour) ? `<img class="card-photo" src="${escapeHtml(firstPhoto(tour))}" alt="" loading="lazy">` : ""}
        <div class="tour-card-top"><span class="difficulty ${String(tour.difficulty).toLowerCase()}">${escapeHtml(tour.difficulty)}</span><button class="card-menu" type="button" data-edit-tour="${index}" aria-label="Редактировать">⋯</button></div>
        <h3>${escapeHtml(tour.name)}</h3>
        <p>${escapeHtml(tour.region)} · ${escapeHtml(tour.activity)}</p>
        ${tour.description ? `<p class="card-desc">${escapeHtml(tour.description)}</p>` : ""}
        <div class="tour-card-footer"><span><b>${tour.days}</b> дн. · ${(tour.images || []).length} фото</span><strong>$${Number(tour.price).toLocaleString("ru-RU")}</strong></div>
        <div class="tour-card-actions"><button type="button" data-edit-tour="${index}">Редактировать</button><button type="button" class="delete-button" data-delete-tour="${index}">Удалить</button></div>
      </article>
    `).join("") || '<div class="empty-state">Туров пока нет</div>';
  }

  function renderPlaces() {
    const search = $("placeSearch").value.trim().toLowerCase();
    const filtered = site.places.map((place, index) => ({ place, index }))
      .filter(({ place }) => !search || `${place.name} ${place.region} ${place.category}`.toLowerCase().includes(search));
    $("placeGrid").innerHTML = filtered.map(({ place, index }) => `
      <article class="tour-card">
        ${firstPhoto(place) ? `<img class="card-photo" src="${escapeHtml(firstPhoto(place))}" alt="" loading="lazy">` : ""}
        <div class="tour-card-top"><span class="difficulty">${escapeHtml(place.category)}</span><button class="card-menu" type="button" data-edit-place="${index}" aria-label="Редактировать">⋯</button></div>
        <h3>${escapeHtml(place.name)}</h3>
        <p>📍 ${escapeHtml(place.region)} · ${(place.images || []).length} фото</p>
        ${place.description ? `<p class="card-desc">${escapeHtml(place.description)}</p>` : ""}
        <div class="tour-card-actions"><button type="button" data-edit-place="${index}">Редактировать</button><button type="button" class="delete-button" data-delete-place="${index}">Удалить</button></div>
      </article>
    `).join("") || '<div class="empty-state">Мест пока нет</div>';
  }

  function renderRegions() {
    $("regionGrid").innerHTML = site.regions.map((region, index) => `
      <article class="tour-card">
        ${firstPhoto(region) ? `<img class="card-photo" src="${escapeHtml(firstPhoto(region))}" alt="" loading="lazy">` : ""}
        <div class="tour-card-top"><span class="difficulty">${region.x}, ${region.y}</span><button class="card-menu" type="button" data-edit-region="${index}" aria-label="Редактировать">⋯</button></div>
        <h3>${escapeHtml(region.name)}</h3>
        <p>${(region.images || []).length} фото</p>
        ${region.description ? `<p class="card-desc">${escapeHtml(region.description)}</p>` : ""}
        <div class="tour-card-actions"><button type="button" data-edit-region="${index}">Редактировать</button></div>
      </article>
    `).join("") || '<div class="empty-state">Областей пока нет</div>';
  }

  function renderContent() {
    $("settingsForm").innerHTML = settingFields.map(([key, label]) => `
      <label class="field ${key === "hero_title" || key === "about" || key === "hero_image" ? "wide" : ""}">
        <span>${label}</span>
        <input data-setting="${key}" value="${escapeHtml(site.settings[key] || "")}">
      </label>
    `).join("");
    $("extrasItineraries").value = JSON.stringify(site.itineraries || [], null, 1);
    $("extrasServices").value = JSON.stringify(site.services || [], null, 1);
    $("extrasFaq").value = JSON.stringify(site.faq || [], null, 1);
    renderLibrary();
  }

  function renderLibrary(filter = "") {
    const q = filter.trim().toLowerCase();
    const items = library.filter((url) => !q || url.toLowerCase().includes(q));
    $("photoLibrary").innerHTML = items.map((url) => `
      <button class="photo-tile" type="button" data-copy-photo="${escapeHtml(url)}" title="Скопировать адрес">
        <img src="${escapeHtml(url)}" alt="" loading="lazy"><span>${escapeHtml(url.split("/").pop())}</span>
      </button>
    `).join("") || '<div class="empty-state">Фотографий нет</div>';
  }

  function renderPicked() {
    const container = $(`${pickerTarget}Photos`);
    if (!container) return;
    container.innerHTML = picked.map((url, i) => `
      <div class="chip-photo"><img src="${escapeHtml(url)}" alt=""><button type="button" data-remove-photo="${i}" aria-label="Убрать фото">×</button></div>
    `).join("");
  }

  function renderPickerLibrary() {
    const q = $("photoSearch").value.trim().toLowerCase();
    const items = library.filter((url) => !q || url.toLowerCase().includes(q));
    $("pickerLibrary").innerHTML = items.map((url) => `
      <button class="photo-tile ${picked.includes(url) ? "selected" : ""}" type="button" data-toggle-photo="${escapeHtml(url)}">
        <img src="${escapeHtml(url)}" alt="" loading="lazy"><span>${escapeHtml(url.split("/").pop())}</span>
      </button>
    `).join("") || '<div class="empty-state">Фотографий нет — загрузите первую</div>';
  }

  async function loadLibrary() {
    library = await api("/api/uploads");
    renderLibrary($("photoSearch") ? $("photoSearch").value : "");
    if ($("photoDialog").open) renderPickerLibrary();
  }

  async function uploadFile(file, target) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast("Файл должен быть до 4 МБ", "error"); return; }
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const result = await api("/api/upload", "POST", { data });
    await loadLibrary();
    if (target) {
      if (!picked.includes(result.url)) picked.push(result.url);
      renderPicked();
      renderPickerLibrary();
    }
    toast("Фотография загружена");
  }

  function openPicker(target, current) {
    pickerTarget = target;
    picked = Array.isArray(current) ? [...current] : [];
    $("photoSearch").value = "";
    renderPicked();
    renderPickerLibrary();
    $("photoDialog").showModal();
  }

  async function loadData() {
    try {
      const [reqs, data, uploads] = await Promise.all([
        api("/api/requests"), api("/api/site"), api("/api/uploads"),
      ]);
      requests = reqs;
      site = data;
      library = uploads;
      $("loginScreen").hidden = true;
      $("adminShell").hidden = false;
      $("key").removeAttribute("required");
      renderStats();
      renderRecentRequests();
      renderMiniTours();
      renderRequestsTable();
      renderTours();
      renderPlaces();
      renderRegions();
      renderContent();
      sessionStorage.setItem("travel_admin_key", $("key").value);
    } catch (error) {
      $("loginError").textContent = error.message === "Неверный ключ администратора" ? "Неверный ключ доступа" : error.message;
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

  async function saveSection(section, value, message) {
    try {
      await api("/api/site", "PUT", { [section]: value });
      site[section] = value;
      renderStats();
      renderMiniTours();
      renderTours();
      renderPlaces();
      renderRegions();
      renderContent();
      toast(message);
      return true;
    } catch (error) {
      toast(error.message, "error");
      return false;
    }
  }

  // --- диалоги туров / мест / областей ---
  function openTourDialog(index = null) {
    pickerTarget = "tour";
    $("tourError").textContent = "";
    $("tourIndex").value = index === null ? "" : String(index);
    $("tourDialogTitle").textContent = index === null ? "Новый тур" : "Редактировать тур";
    if (index === null) {
      $("tourForm").reset();
      $("tourDifficulty").value = "Moderate";
      picked = [];
    } else {
      const t = site.tours[index];
      $("tourName").value = t.name;
      $("tourRegion").value = t.region;
      $("tourActivity").value = t.activity;
      $("tourDays").value = t.days;
      $("tourPrice").value = t.price;
      $("tourDifficulty").value = t.difficulty;
      $("tourDescription").value = t.description || "";
      $("tourDescriptionEn").value = t.description_en || "";
      picked = [...(t.images || [])];
    }
    renderPicked();
    $("tourDialog").showModal();
  }

  function openPlaceDialog(index = null) {
    pickerTarget = "place";
    $("placeError").textContent = "";
    $("placeIndex").value = index === null ? "" : String(index);
    $("placeDialogTitle").textContent = index === null ? "Новое место" : "Редактировать место";
    if (index === null) {
      $("placeForm").reset();
      $("placeCategory").value = "Lakes";
      picked = [];
    } else {
      const p = site.places[index];
      $("placeName").value = p.name;
      $("placeRegion").value = p.region || "";
      $("placeCategory").value = p.category || "Lakes";
      $("placeSummary").value = p.summary || "";
      $("placeDescription").value = p.description || "";
      $("placeDescriptionEn").value = p.description_en || "";
      picked = [...(p.images || [])];
    }
    renderPicked();
    $("placeDialog").showModal();
  }

  function openRegionDialog(index = null) {
    pickerTarget = "region";
    $("regionError").textContent = "";
    $("regionIndex").value = String(index);
    $("regionDialogTitle").textContent = `Область: ${site.regions[index].name}`;
    const r = site.regions[index];
    $("regionName").value = r.name;
    $("regionX").value = r.x;
    $("regionY").value = r.y;
    $("regionDescription").value = r.description || "";
    picked = [...(r.images || [])];
    renderPicked();
    $("regionDialog").showModal();
  }

  // --- события ---
  $("loginForm").addEventListener("submit", (event) => { event.preventDefault(); loadData(); });
  $("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("travel_admin_key");
    $("key").value = "";
    $("adminShell").hidden = true;
    $("loginScreen").hidden = false;
  });
  $("menuButton").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));
  $("motionToggle").addEventListener("click", () => {
    lite = !lite;
    localStorage.setItem("kt_admin_lite", lite ? "1" : "0");
    applyLite();
    toast(lite ? "Лёгкий режим включён" : "Мягкие анимации включены");
  });
  document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  document.querySelectorAll("[data-view-link]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.viewLink)));
  $("requestSearch").addEventListener("input", renderRequestsTable);
  $("statusFilter").addEventListener("change", renderRequestsTable);
  $("tourSearch").addEventListener("input", renderTours);
  $("placeSearch").addEventListener("input", renderPlaces);
  $("photoSearch").addEventListener("input", renderPickerLibrary);
  $("requestsTable").addEventListener("change", (event) => {
    if (event.target.matches("[data-request-status]")) updateRequestStatus(Number(event.target.dataset.requestStatus), event.target.value);
  });
  $("addTourButton").addEventListener("click", () => openTourDialog());
  $("addPlaceButton").addEventListener("click", () => openPlaceDialog());
  $("closeTourDialog").addEventListener("click", () => $("tourDialog").close());
  $("cancelTourDialog").addEventListener("click", () => $("tourDialog").close());
  $("tourDialog").addEventListener("click", (event) => { if (event.target === $("tourDialog")) $("tourDialog").close(); });

  $("saveSettings").addEventListener("click", async () => {
    const settings = { ...site.settings };
    document.querySelectorAll("[data-setting]").forEach((input) => { settings[input.dataset.setting] = input.value.trim(); });
    await saveSection("settings", settings, "Тексты и контакты сохранены");
  });

  $("saveExtras").addEventListener("click", async () => {
    try {
      const itineraries = JSON.parse($("extrasItineraries").value);
      const services = JSON.parse($("extrasServices").value);
      const faq = JSON.parse($("extrasFaq").value);
      if (!Array.isArray(itineraries) || !Array.isArray(services) || !Array.isArray(faq)) throw new Error("Каждый раздел должен быть списком");
      await api("/api/site", "PUT", { itineraries, services, faq });
      site.itineraries = itineraries;
      site.services = services;
      site.faq = faq;
      toast("Разделы сайта сохранены");
    } catch (error) {
      toast("Ошибка JSON: " + error.message, "error");
    }
  });

  $("libraryUpload").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (file) try { await uploadFile(file); } catch (error) { toast(error.message, "error"); }
  });
  $("pickerUpload").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (file) try { await uploadFile(file, pickerTarget); } catch (error) { toast(error.message, "error"); }
  });
  $("applyPhotos").addEventListener("click", () => {
    renderPicked();
    $("photoDialog").close();
  });

  document.addEventListener("click", async (event) => {
    let x;
    if (x = event.target.closest("[data-close]")) {
      $(x.dataset.close).close();
    } else if (x = event.target.closest("[data-picker]")) {
      const target = x.dataset.picker;
      const current = target === "tour"
        ? ($("tourIndex").value === "" ? [] : (site.tours[Number($("tourIndex").value)] || {}).images)
        : target === "place"
          ? ($("placeIndex").value === "" ? [] : (site.places[Number($("placeIndex").value)] || {}).images)
          : (site.regions[Number($("regionIndex").value)] || {}).images;
      openPicker(target, current);
    } else if (x = event.target.closest("[data-remove-photo]")) {
      picked.splice(Number(x.dataset.removePhoto), 1);
      renderPicked();
      renderPickerLibrary();
    } else if (x = event.target.closest("[data-toggle-photo]")) {
      const url = x.dataset.togglePhoto;
      picked = picked.includes(url) ? picked.filter((p) => p !== url) : [...picked, url];
      renderPicked();
      renderPickerLibrary();
    } else if (x = event.target.closest("[data-copy-photo]")) {
      try {
        await navigator.clipboard.writeText(x.dataset.copyPhoto);
        toast("Адрес фото скопирован");
      } catch { toast(x.dataset.copyPhoto); }
    } else if (x = event.target.closest("[data-edit-tour]")) {
      openTourDialog(Number(x.dataset.editTour));
    } else if (x = event.target.closest("[data-delete-tour]")) {
      const index = Number(x.dataset.deleteTour);
      if (!confirm(`Удалить тур «${site.tours[index].name}»?`)) return;
      const next = site.tours.filter((_, i) => i !== index);
      await saveSection("tours", next, "Тур удален");
    } else if (x = event.target.closest("[data-edit-place]")) {
      openPlaceDialog(Number(x.dataset.editPlace));
    } else if (x = event.target.closest("[data-delete-place]")) {
      const index = Number(x.dataset.deletePlace);
      if (!confirm(`Удалить место «${site.places[index].name}»?`)) return;
      const next = site.places.filter((_, i) => i !== index);
      await saveSection("places", next, "Место удалено");
    } else if (x = event.target.closest("[data-edit-region]")) {
      openRegionDialog(Number(x.dataset.editRegion));
    }
  });

  $("tourForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const indexValue = $("tourIndex").value;
    const tour = {
      name: $("tourName").value.trim(), region: $("tourRegion").value.trim(),
      activity: $("tourActivity").value.trim(), days: Number($("tourDays").value),
      price: Number($("tourPrice").value), difficulty: $("tourDifficulty").value,
      description: $("tourDescription").value.trim(), description_en: $("tourDescriptionEn").value.trim(),
      images: [...picked],
    };
    if (!tour.name || !tour.region || tour.days < 1 || tour.price < 0) {
      $("tourError").textContent = "Заполните все поля корректно";
      return;
    }
    const next = [...site.tours];
    if (indexValue === "") next.push(tour); else next[Number(indexValue)] = tour;
    if (await saveSection("tours", next, indexValue === "" ? "Тур добавлен" : "Тур обновлен")) $("tourDialog").close();
  });

  $("placeForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const indexValue = $("placeIndex").value;
    const place = {
      name: $("placeName").value.trim(), region: $("placeRegion").value.trim(),
      category: $("placeCategory").value, summary: $("placeSummary").value.trim(),
      description: $("placeDescription").value.trim(), description_en: $("placeDescriptionEn").value.trim(),
      images: [...picked], image: picked[0] || "",
    };
    if (!place.name) { $("placeError").textContent = "Укажите название места"; return; }
    const next = [...site.places];
    if (indexValue === "") next.push(place); else next[Number(indexValue)] = place;
    if (await saveSection("places", next, indexValue === "" ? "Место добавлено" : "Место обновлено")) $("placeDialog").close();
  });

  $("regionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const index = Number($("regionIndex").value);
    const next = [...site.regions];
    next[index] = {
      ...next[index], name: $("regionName").value.trim(),
      x: Number($("regionX").value), y: Number($("regionY").value),
      description: $("regionDescription").value.trim(), images: [...picked], image: picked[0] || "",
    };
    if (await saveSection("regions", next, "Область обновлена")) $("regionDialog").close();
  });

  const savedKey = sessionStorage.getItem("travel_admin_key");
  if (savedKey) $("key").value = savedKey;
  if (savedKey) loadData();
})();
