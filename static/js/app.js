/* Kyrgyzstan Travel — клиентская часть
   Все тексты, места, регионы, туры и фотографии приходят из /api/site
   и редактируются в админ-панели /admin. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const img = (src, alt = '', attrs = '') =>
    src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" ${attrs}>` : '';

  const L = {
    brand: ['Kyrgyzstan Travel', 'Kyrgyzstan Travel'],
    reg: ['Регион', 'Region'], act: ['Активность', 'Activity'],
    date: ['Дата', 'Date'], guests: ['Гости', 'Guests'],
    plan: ['Подобрать тур →', 'Plan Your Adventure →'],
    heroHint: ['Нажмите на любое место или тур, чтобы прочитать о нём и посмотреть фотографии.',
      'Click any place or tour to read a short story and browse photos.'],
    caption: ['Тихие горы, тёплые люди', 'Quiet mountains, warm people'],
    top: ['Топ-5 мест', 'Top 5 Epic Locations'],
    topTitle: ['Места, в которые хочется возвращаться', 'Places worth coming back to'],
    all: ['Все локации', 'Explore All Destinations'],
    map: ['Карта регионов', 'Interactive Regions Map'],
    mapTitle: ['Семь областей Кыргызстана', 'Seven regions of Kyrgyzstan'],
    tours: ['Туры и активности', 'Tours & Activities'],
    toursTitle: ['Маршруты под ваш ритм', 'Routes at your own pace'],
    view: ['Все туры', 'View All Tours'],
    itin: ['Маршруты', 'Itineraries'],
    itinTitle: ['Готовые идеи для поездки', 'Ready-made journey ideas'],
    serv: ['Услуги', 'Services'],
    servTitle: ['Забота на каждом километре', 'Care at every kilometre'],
    guide: ['Туристу', 'Travel Guide'],
    guideTitle: ['Небольшая памятка', 'A gentle travel guide'],
    about: ['О проекте', 'About'],
    ask: ['Задать вопрос', 'Ask a question'],
    book: ['Забронировать', 'Book Now'],
    found: ['Найдено: ', 'Found: '],
    read: ['Подробнее', 'Read more'],
    locations: ['локаций', 'locations'],
    send: ['Отправить', 'Send request'],
    requestSent: ['Заявка принята. Мы свяжемся с вами.', 'Request received. We will contact you.'],
    sendError: ['Не удалось отправить. Попробуйте ещё раз.', 'Could not send. Please try again.'],
    fillFields: ['Заполните имя и контакт', 'Enter your name and contact'],
    name: ['Имя', 'Name'], contact: ['Телефон или email', 'Phone or email'],
    search: ['Поиск', 'Search'], searchHint: ['Озеро, trek, Ош…', 'Lake, trek, Osh…'],
    nothing: ['Ничего не найдено', 'Nothing found'],
    photoOf: ['Фотографии', 'Photos'],
    dest: ['Места', 'Places'], map: ['Карта', 'Map'],
    tours: ['Туры', 'Tours'], itin: ['Маршруты', 'Itineraries'],
    serv: ['Услуги', 'Services'], guide: ['Памятка', 'Guide'],
    about: ['О проекте', 'About'],
    chatTitle: ['Помощник', 'Travel helper'],
    chatSub: ['Подскажу по местам и турам', 'Places, tours and booking'],
    chatHello: ['Здравствуйте! Я помогу выбрать место или тур. Спросите, например: «Сон-Куль» или «как забронировать?»',
      'Hello! Ask me about a place or tour — for example “Son-Kul” or “how to book?”'],
    chatMore: ['Подробнее и фото', 'Details & photos'],
    chatFallback: ['Могу рассказать о любом месте, области или туре, помочь с бронированием и подсказать контакты.',
      'I can tell you about any place, region or tour, help with booking and share contacts.'],
  };
  const t = (k) => (L[k] || ['', ''])[ru];

  let SITE = { settings: {}, places: [], regions: [], tours: [], itineraries: [], services: [], faq: [] };
  let ru = 1, all = 0, cat = 'All';

  // --- лёгкий режим анимаций для слабых устройств ---
  const litePref = localStorage.getItem('kt_lite');
  const lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
                 (navigator.deviceMemory && navigator.deviceMemory <= 2);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lite = litePref === '1' || (litePref === null && (lowEnd || reduced));
  function applyLite() {
    document.body.classList.toggle('lite', lite);
    $('motionToggle').classList.toggle('is-lite', lite);
    $('motionToggle').setAttribute('aria-pressed', String(lite));
    $('motionToggle').title = lite ? 'Включить мягкие анимации' : 'Лёгкий режим (без анимаций)';
    if (lite) $$('.reveal').forEach((el) => el.classList.add('in'));
  }
  document.body.classList.add('js-ready');
  applyLite();

  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }) : null;

  function observe() {
    $$('.reveal:not(.in)').forEach((el) => {
      if (lite || !io) el.classList.add('in');
      else io.observe(el);
    });
  }

  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // --- рендер секций из данных сайта ---
  function renderHero() {
    const s = SITE.settings || {};
    if (s.badge) $('badge').textContent = s.badge;
    $('heroTitle').textContent = s.hero_title || 'Kyrgyzstan';
    $('heroSub').textContent = s.hero_sub || '';
    if (s.hero_image) $('heroImage').src = s.hero_image;
    $('aboutText').textContent = s.about || '';
    $('footerNote').textContent = s.footer_note || '';
    $('footerBrand').textContent = s.site_title || 'Kyrgyzstan Travel';
    $('footerContacts').textContent = [s.contact_phone, s.contact_email].filter(Boolean).join(' · ');
    if (s.contact_phone) $('whatsappLink').href = 'https://wa.me/?text=' + encodeURIComponent(s.contact_phone + ' — Kyrgyzstan Travel');
    if (s.contact_email) $('telegramLink').href = 'https://t.me/share/url?url=' + encodeURIComponent(location.origin) + '&text=' + encodeURIComponent(s.contact_email);
    document.title = (s.site_title || 'Kyrgyzstan Travel') + ' — Кыргызстан';
  }

  function cardHtml(title, sub, photo, extra = '', attr = '') {
    return `<article class="card reveal" tabindex="0" ${attr}>
      <div class="ph">${img(photo, title)}</div>
      <div class="body"><h3>${esc(title)}</h3><p class="sub">${esc(sub)}</p>${extra}</div>
    </article>`;
  }

  function placePhoto(p) { return p.image || (p.images && p.images[0]) || ''; }
  function tourPhoto(x) {
    return (x.images && x.images[0]) ||
      ((SITE.regions.find((r) => r.name === x.region) || {}).image) || '';
  }

  function places() {
    const list = SITE.places.slice(0, all ? SITE.places.length : 5);
    $('places').innerHTML = list.map((p, i) =>
      cardHtml(p.name, `${p.region} · ${p.summary || ''}`, placePhoto(p), '', `data-place="${i}"`)
    ).join('');
    $('all').hidden = !!all || SITE.places.length <= 5;
    observe();
  }

  function mapDraw() {
    const v = SITE.places.filter((p) => cat === 'All' || p.category === cat);
    const categories = ['All', ...new Set(SITE.places.map((p) => p.category).filter(Boolean))];
    $('filters').innerHTML = categories.map((c) =>
      `<button class="f" type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)} ${SITE.places.filter((p) => c === 'All' || p.category === c).length}</button>`
    ).join(' ');
    const n = (r) => v.filter((p) => p.region === r).length;
    $('dots').innerHTML = SITE.regions.filter((r) => n(r.name)).map((r) =>
      `<circle cx="${Number(r.x) || 500}" cy="${Number(r.y) || 400}" r="7" data-region="${esc(r.name)}"><title>${esc(r.name)}</title></circle>`
    ).join('');
    $('regions').innerHTML = SITE.regions.map((r) => `
      <button class="region reveal" type="button" data-region="${esc(r.name)}">
        ${r.image ? `<div class="ph" style="aspect-ratio:16/9;border-radius:8px;overflow:hidden;margin-bottom:10px">${img(r.image, r.name)}</div>` : ''}
        <h3>📍 ${esc(r.name)}</h3>
        <small>${n(r.name)} ${t('locations')}</small>
      </button>`).join('');
    observe();
  }

  function tours(r = '', a = '') {
    const list = SITE.tours.map((x, i) => [x, i]).filter(([x]) =>
      (!r || x.region === r) && (!a || x.activity === a));
    $('found').textContent = t('found') + list.length;
    $('list').innerHTML = list.map(([x, i]) => cardHtml(
      x.name, `${x.region} · ${x.days} days · ${x.difficulty}`, tourPhoto(x),
      `<div class="row"><span class="price">${Number(x.price).toLocaleString('en-US')} USD</span>
       <button type="button" data-book="${esc(x.name)}">${t('book')}</button></div>`,
      `data-tour="${i}"`
    )).join('');
    observe();
  }

  function renderExtras() {
    $('plans').innerHTML = (SITE.itineraries || []).map((p) => {
      const title = Array.isArray(p) ? p[0] : p.title;
      const days = Array.isArray(p) ? p[1] : p.days;
      return `<details class="reveal"><summary>${esc(title)}</summary>
        <ol>${(days || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
        <button type="button" data-book="${esc(title)}">${t('book')}</button></details>`;
    }).join('');
    $('services').innerHTML = (SITE.services || []).map((s) => {
      const title = Array.isArray(s) ? s[0] : s.title;
      const desc = Array.isArray(s) ? s[1] : s.description;
      return `<article class="region reveal"><h3>${esc(title)}</h3><p>${esc(desc)}</p>
        <button type="button" style="margin-top:12px;padding:9px 16px;border-radius:999px;background:var(--alt);font-size:12px;font-weight:600" data-book="${esc(title)}">${t('book')}</button></article>`;
    }).join('');
    $('faq').innerHTML = (SITE.faq || []).map((f) => {
      const q = Array.isArray(f) ? f[0] : f.question;
      const a = Array.isArray(f) ? f[1] : f.answer;
      return `<details class="reveal"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`;
    }).join('');
    observe();
  }

  function lang() {
    document.documentElement.lang = ru ? 'ru' : 'en';
    document.querySelectorAll('[data-i]').forEach((el) => { el.textContent = t(el.dataset.i); });
    $('lang').textContent = (ru ? 'RU' : 'EN') + ' 🌐';
    $('nav').innerHTML = ['dest', 'tours', 'itin', 'serv', 'guide', 'about']
      .map((k) => `<a href="#${k}">${t(k)}</a>`).join('');
    $('reg').innerHTML = `<option value="">${ru ? 'Все регионы' : 'All regions'}</option>` +
      SITE.regions.map((r) => `<option value="${esc(r.name)}">${esc(r.name)}</option>`).join('');
    $('act').innerHTML = `<option value="">${ru ? 'Все активности' : 'All activities'}</option>` +
      [...new Set(SITE.tours.map((x) => x.activity).filter(Boolean))]
        .map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('');
    tours($('reg').value, $('act').value);
    renderExtras();
  }

  // --- модальные окна с галереей ---
  function open(html) {
    $('box').innerHTML = html;
    if (!$('dlg').open) $('dlg').showModal();
    const main = $('gMain');
    if (main) $('box').animate?.([{ opacity: 0.75 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }

  function gallery(images, title) {
    const list = (images || []).filter(Boolean);
    if (!list.length) return '';
    return `<img class="gallery-main" id="gMain" src="${esc(list[0])}" alt="${esc(title)}" decoding="async">
      ${list.length > 1 ? `<div class="thumbs">${list.map((src, i) =>
        `<button type="button" class="${i === 0 ? 'active' : ''}" data-g="${i}" aria-label="Фото ${i + 1}">${img(src, '')}</button>`
      ).join('')}</div>` : ''}`;
  }

  const descOf = (o) => (ru
    ? (o.description || o.description_en || o.summary)
    : (o.description_en || o.description || o.summary)) || '';

  function detailPlace(i) {
    const p = SITE.places[i];
    if (!p) return;
    open(`<h3>${esc(p.name)}</h3>
      ${gallery(p.images && p.images.length ? p.images : [p.image], p.name)}
      <div class="meta-list"><span class="chip">📍 ${esc(p.region)}</span>${
        p.category ? `<span class="chip">${esc(p.category)}</span>` : ''}${
        p.summary ? `<span class="chip">${esc(p.summary)}</span>` : ''}</div>
      <p>${esc(descOf(p))}</p>
      <button class="btn-primary" type="button" data-book="${esc(p.name)}"><span>${t('book')}</span></button>`);
  }

  function detailTour(i) {
    const x = SITE.tours[i];
    if (!x) return;
    const region = SITE.regions.find((r) => r.name === x.region) || {};
    open(`<h3>${esc(x.name)}</h3>
      ${gallery(x.images && x.images.length ? x.images : [tourPhoto(x)], x.name)}
      <div class="meta-list"><span class="chip">📍 ${esc(x.region)}</span>
        <span class="chip">${esc(x.activity)}</span><span class="chip">${x.days} ${ru ? 'дн.' : 'days'}</span>
        <span class="chip">${esc(x.difficulty)}</span><span class="chip price">${Number(x.price).toLocaleString('en-US')} USD</span></div>
      <p>${esc(descOf(x) || region.description || '')}</p>
      <button class="btn-primary" type="button" data-book="${esc(x.name)}"><span>${t('book')}</span></button>`);
  }

  function detailRegion(name) {
    const r = SITE.regions.find((x) => x.name === name);
    if (!r) return;
    const list = SITE.places.filter((p) => p.region === name);
    open(`<h3>${esc(r.name)}</h3>
      ${gallery(r.images && r.images.length ? r.images : [r.image], r.name)}
      <p>${esc(r.description || '')}</p>
      ${list.map((p, i) => `<button class="mini-place" type="button" data-place="${SITE.places.indexOf(p)}">
        ${img(placePhoto(p), p.name)}<span><strong>${esc(p.name)}</strong><br><small>${esc(p.category || '')}</small></span>
      </button>`).join('')}`);
  }

  function book(item) {
    open(`<h3>${esc(item)}</h3>
      <input id="bn" type="text" placeholder="${esc(t('name'))}" autocomplete="name">
      <input id="bc" type="text" placeholder="${esc(t('contact'))}" autocomplete="tel">
      <input id="bd" type="date" value="${esc($('date').value)}">
      <input id="bg" type="number" min="1" max="12" value="${esc($('guests').value || 2)}">
      <button class="btn-primary" id="send" type="button" data-n="${esc(item)}"><span>${t('send')}</span></button>
      <p class="err" id="err" role="alert"></p>`);
  }

  async function submit(btn) {
    const d = {
      item: btn.dataset.n, name: $('bn').value.trim(), contact: $('bc').value.trim(),
      date: $('bd').value, guests: Number($('bg').value) || 1,
    };
    if (!d.name || !d.contact) { $('err').textContent = t('fillFields'); return; }
    btn.disabled = true;
    try {
      const r = await fetch('/api/requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d),
      });
      if (!r.ok) throw 0;
      open(`<h3>✓ ${esc(d.item)}</h3><p>${t('requestSent')}</p>`);
    } catch {
      btn.disabled = false;
      $('err').textContent = t('sendError');
    }
  }

  function find() {
    open(`<h3>${t('search')}</h3><input id="s" type="search" placeholder="${esc(t('searchHint'))}" autocomplete="off"><div id="res"></div>`);
    const input = $('s');
    input.focus();
    input.addEventListener('input', () => {
      const v = input.value.trim().toLowerCase();
      if (!v) { $('res').innerHTML = ''; return; }
      const hit = (text) => (text || '').toLowerCase().includes(v);
      const pRes = SITE.places.map((p, i) => hit(p.name + p.region + p.category + p.summary + p.description)
        ? `<button class="mini-place" type="button" data-place="${i}">${img(placePhoto(p), p.name)}<strong>${esc(p.name)}</strong></button>` : '').join('');
      const tRes = SITE.tours.map((x, i) => hit(x.name + x.region + x.activity + x.description)
        ? `<button class="mini-place" type="button" data-tour="${i}">${img(tourPhoto(x), x.name)}<strong>${esc(x.name)}</strong></button>` : '').join('');
      const rRes = SITE.regions.map((r) => hit(r.name + r.description)
        ? `<p><button class="ghost" type="button" data-region="${esc(r.name)}">📍 ${esc(r.name)}</button></p>` : '').join('');
      $('res').innerHTML = (pRes + tRes + rRes) || `<p>${t('nothing')}</p>`;
    });
  }

  // --- события ---
  document.addEventListener('click', (e) => {
    const q = (s) => e.target.closest(s);
    let x;
    if (x = q('[data-g]')) {
      const thumbs = $$('#box [data-g]');
      const images = thumbs.map((b) => {
        const im = b.querySelector('img');
        return im ? im.src : '';
      });
      thumbs.forEach((b) => b.classList.toggle('active', b === x));
      const main = $('gMain');
      if (main && images[Number(x.dataset.g)]) {
        main.style.animation = 'none';
        main.src = images[Number(x.dataset.g)];
        void main.offsetWidth;
        main.style.animation = '';
      }
    } else if (x = q('[data-chat-place]')) detailPlace(Number(x.dataset.chatPlace));
    else if (x = q('[data-chat-tour]')) detailTour(Number(x.dataset.chatTour));
    else if (x = q('[data-chat-book]')) book(x.dataset.chatBook);
    else if (x = q('[data-book]')) book(x.dataset.book);
    else if (x = q('[data-place]')) detailPlace(Number(x.dataset.place));
    else if (x = q('[data-tour]')) detailTour(Number(x.dataset.tour));
    else if (x = q('[data-region]')) detailRegion(x.dataset.region);
    else if (x = q('[data-cat]')) { cat = x.dataset.cat; mapDraw(); }
    else if (x = q('#send')) submit(x);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('card')) e.target.click();
    if (e.key === 'Escape' && $('dlg').open) $('dlg').close();
  });
  $('close').onclick = () => $('dlg').close();
  $('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) $('dlg').close(); });
  $('all').onclick = () => { all = 1; places(); };
  $('reset').onclick = () => { $('reg').value = ''; $('act').value = ''; tours(); };
  $('plan').onclick = () => { tours($('reg').value, $('act').value); $('tours').scrollIntoView({ behavior: lite ? 'auto' : 'smooth' }); };
  $('lang').onclick = () => { ru = 1 - ru; lang(); };
  $('find').onclick = find;
  $('motionToggle').onclick = () => {
    lite = !lite;
    localStorage.setItem('kt_lite', lite ? '1' : '0');
    applyLite();
    toast(lite ? (ru ? 'Лёгкий режим включён' : 'Lite motion enabled') : (ru ? 'Мягкие анимации включены' : 'Soft motion enabled'));
  };

  // --- лёгкий помощник на сайте ---
  function chatBubble(text, who = 'bot') {
    const log = $('chatLog');
    const el = document.createElement('div');
    el.className = 'bubble ' + who;
    el.innerHTML = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function chatAsk(question) {
    const q = question.trim().toLowerCase();
    if (!q) return;
    chatBubble(esc(question), 'me');
    const hit = (s) => (s || '').toLowerCase().includes(q);
    const place = SITE.places.find((p) => hit(`${p.name} ${p.region} ${p.category} ${p.summary} ${p.description}`));
    const tour = SITE.tours.find((x) => hit(`${x.name} ${x.region} ${x.activity} ${x.description}`));
    const faq = (SITE.faq || []).find((f) => hit(`${f[0]} ${f[1]}`));
    const s = SITE.settings || {};

    let answer = '';
    if (/брон|заказ|заявк|book|contact|контакт|телефон|email/.test(q) && !place && !tour) {
      answer = esc([s.contact_phone, s.contact_email].filter(Boolean).join(' · ') || t('chatFallback')) +
        ` <button type="button" data-chat-book="${esc('Вопрос')}">${esc(t('book'))}</button>`;
    } else if (place) {
      const i = SITE.places.indexOf(place);
      answer = `<strong>${esc(place.name)}</strong> (${esc(place.region)}) — ${esc(descOf(place).slice(0, 220))}` +
        ` <button type="button" data-chat-place="${i}">${esc(t('chatMore'))}</button>`;
    } else if (tour) {
      const i = SITE.tours.indexOf(tour);
      answer = `<strong>${esc(tour.name)}</strong> — ${tour.days} ${ru ? 'дн.' : 'days'}, ${Number(tour.price).toLocaleString('en-US')} USD. ${esc(descOf(tour).slice(0, 200))}` +
        ` <button type="button" data-chat-tour="${i}">${esc(t('chatMore'))}</button>`;
    } else if (/област|регион|region/.test(q)) {
      answer = esc(ru ? 'Выберите область:' : 'Choose a region:') + '<br>' +
        SITE.regions.map((r) => `<button type="button" data-region="${esc(r.name)}">${esc(r.name)}</button>`).join(' ');
    } else {
      const region = SITE.regions.find((r) => r.name.toLowerCase().includes(q));
      if (region) answer = `<strong>${esc(region.name)}</strong> — ${esc(region.description || '')}`;
      else if (faq) answer = `<strong>${esc(faq[0])}</strong> — ${esc(faq[1])}`;
      else answer = esc(t('chatFallback'));
    }
    chatBubble(answer);
  }

  function chatInit() {
    const quick = [
      [ru ? 'Сон-Куль' : 'Son-Kul', () => chatAsk(ru ? 'Сон-Куль' : 'Son-Kul')],
      [ru ? 'Как забронировать?' : 'How to book?', () => chatAsk(ru ? 'забронировать' : 'book')],
      [ru ? 'Регионы' : 'Regions', () => chatAsk(ru ? 'Области' : 'Regions')],
      [ru ? 'Контакты' : 'Contacts', () => chatAsk('контакты')],
    ];
    $('chatQuick').innerHTML = quick.map(([label], i) =>
      `<button type="button" data-chat-quick="${i}">${esc(label)}</button>`).join('');
    $('chatQuick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-chat-quick]');
      if (b) quick[Number(b.dataset.chatQuick)][1]();
    });
    $('chatFab').addEventListener('click', () => {
      const open = $('chatPanel').hidden;
      $('chatPanel').hidden = !open;
      if (open && !$('chatLog').children.length) chatBubble(esc(t('chatHello')));
      if (open) $('chatText').focus();
    });
    $('chatClose').addEventListener('click', () => { $('chatPanel').hidden = true; });
    $('chatForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('chatText');
      chatAsk(input.value);
      input.value = '';
    });
  }

  async function init() {
    try {
      const r = await fetch('/api/site');
      if (!r.ok) throw 0;
      SITE = await r.json();
    } catch {
      toast(ru ? 'Не удалось загрузить данные сайта' : 'Could not load site data');
    }
    renderHero();
    lang();
    places();
    mapDraw();
    chatInit();
    observe();
  }
  init();
})();
