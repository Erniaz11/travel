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

  const LANGUAGES = [
    { code: 'ru', label: 'RU' },
    { code: 'en', label: 'EN' },
    { code: 'ky', label: 'KY' },
  ];
  const L = {
    brand: ['Kyrgyzstan Travel', 'Kyrgyzstan Travel', 'Kyrgyzstan Travel'],
    reg: ['Регион', 'Region', 'Аймак'],
    act: ['Активность', 'Activity', 'Иш-аракет'],
    date: ['Дата', 'Date', 'Дата'],
    guests: ['Гости', 'Guests', 'Коноктор'],
    plan: ['Подобрать тур →', 'Plan Your Adventure →', 'Тур тандоо →'],
    heroHint: [
      'Нажмите на любое место или тур, чтобы прочитать о нём и посмотреть фотографии.',
      'Click any place or tour to read a short story and browse photos.',
      'Жер же тур тууралуу окуп, сүрөттөрүн көрүү үчүн аны басыңыз.',
    ],
    caption: ['Тихие горы, тёплые люди', 'Quiet mountains, warm people', 'Тынч тоолор, меймандос адамдар'],
    top: ['Топ-5 мест', 'Top 5 places', 'Мыкты 5 жер'],
    topTitle: ['Места, в которые хочется возвращаться', 'Places worth coming back to', 'Кайра баргың келген жерлер'],
    all: ['Все локации', 'Explore all destinations', 'Бардык жерлер'],
    allCategories: ['Все', 'All', 'Баары'],
    map: ['Карта регионов', 'Regions map', 'Аймактар картасы'],
    mapTitle: ['Семь областей Кыргызстана', 'Seven regions of Kyrgyzstan', 'Кыргызстандын жети облусу'],
    dest: ['Места', 'Places', 'Жерлер'],
    tours: ['Туры и активности', 'Tours & activities', 'Турлар жана активдүүлүктөр'],
    toursNav: ['Туры', 'Tours', 'Турлар'],
    toursTitle: ['Маршруты под ваш ритм', 'Routes at your own pace', 'Сиздин ыргагыңызга ылайык маршруттар'],
    view: ['Все туры', 'View all tours', 'Бардык турлар'],
    itin: ['Маршруты', 'Itineraries', 'Маршруттар'],
    itinTitle: ['Готовые идеи для поездки', 'Ready-made journey ideas', 'Саякат үчүн даяр идеялар'],
    serv: ['Услуги', 'Services', 'Кызматтар'],
    servTitle: ['Забота на каждом километре', 'Care at every kilometre', 'Ар бир чакырымда кам көрүү'],
    guide: ['Туристу', 'Travel guide', 'Саякатчыга'],
    guideTitle: ['Небольшая памятка', 'A gentle travel guide', 'Саякат боюнча кыскача эскертме'],
    about: ['О проекте', 'About', 'Долбоор жөнүндө'],
    ask: ['Задать вопрос', 'Ask a question', 'Суроо берүү'],
    book: ['Забронировать', 'Book now', 'Брондоо'],
    found: ['Найдено: ', 'Found: ', 'Табылды: '],
    locations: ['локаций', 'locations', 'жер'],
    read: ['Подробности', 'Details', 'Кененирээк'],
    send: ['Отправить', 'Send request', 'Жөнөтүү'],
    requestSent: ['Заявка принята. Мы свяжемся с вами.', 'Request received. We will contact you.', 'Өтүнмө кабыл алынды. Сиз менен байланышабыз.'],
    sendError: ['Не удалось отправить. Попробуйте ещё раз.', 'Could not send. Please try again.', 'Жөнөтүү мүмкүн болгон жок. Кайра аракет кылыңыз.'],
    fillFields: ['Заполните имя и контакт', 'Enter your name and contact', 'Атыңызды жана байланышыңызды жазыңыз'],
    name: ['Имя', 'Name', 'Аты'],
    contact: ['Телефон или email', 'Phone or email', 'Телефон же электрондук почта'],
    search: ['Поиск', 'Search', 'Издөө'],
    searchHint: ['Озеро, trek, Ош…', 'Lake, trek, Osh…', 'Көл, жөө жүрүш, Ош…'],
    nothing: ['Ничего не найдено', 'Nothing found', 'Эч нерсе табылган жок'],
    photoOf: ['Фотографии', 'Photos', 'Сүрөттөр'],
    photo: ['Фото', 'Photo', 'Сүрөт'],
    question: ['Вопрос', 'Question', 'Суроо'],
    chatTitle: ['Помощник', 'Travel helper', 'Жардамчы'],
    chatSub: ['Подскажу по местам и турам', 'Places, tours and booking', 'Жерлер, турлар жана брондоо'],
    chatHello: [
      'Здравствуйте! Я помогу выбрать место или тур. Спросите, например: «Сон-Куль» или «как забронировать?»',
      'Hello! Ask me about a place or tour — for example “Son-Kul” or “how to book?”',
      'Саламатсызбы! Жер же тур тандоого жардам берем. Мисалы, «Соң-Көл» же «кантип брондосо болот?» деп сураңыз.',
    ],
    chatMore: ['Подробнее и фото', 'Details & photos', 'Кененирээк жана сүрөттөр'],
    chatFallback: [
      'Могу рассказать о любом месте, области или туре, помочь с бронированием и подсказать контакты.',
      'I can tell you about any place, region or tour, help with booking and share contacts.',
      'Каалаган жер же тур жөнүндө айтып, брондоого жардам берип, байланыш маалыматтарын бере алам.',
    ],
    allRegions: ['Все регионы', 'All regions', 'Бардык аймактар'],
    allActivities: ['Все активности', 'All activities', 'Бардык активдүүлүктөр'],
    days: ['дн.', 'days', 'күн'],
    chooseRegion: ['Выберите область:', 'Choose a region:', 'Облусту тандаңыз:'],
    liteOn: ['Лёгкий режим включён', 'Lite motion enabled', 'Жеңил режим күйгүзүлдү'],
    liteOff: ['Мягкие анимации включены', 'Soft motion enabled', 'Жумшак анимациялар күйгүзүлдү'],
    liteTitleOn: ['Включить мягкие анимации', 'Enable soft animations', 'Жумшак анимацияларды күйгүзүү'],
    liteTitleOff: ['Лёгкий режим (без анимаций)', 'Lite mode (no animations)', 'Жеңил режим (анимациясыз)'],
    loadError: ['Не удалось загрузить данные сайта', 'Could not load site data', 'Сайттын маалыматтарын жүктөө мүмкүн болгон жок'],
    metaDescription: [
      'Горные озёра, юрты кочевников и история Шёлкового пути. Туры и маршруты по Кыргызстану.',
      'Mountain lakes, nomad yurts and Silk Road history. Tours and journeys across Kyrgyzstan.',
      'Тоолуу көлдөр, көчмөндөрдүн боз үйлөрү жана Жибек жолунун тарыхы. Кыргызстан боюнча турлар жана маршруттар.',
    ],
    titleSuffix: ['мягкие путешествия по Кыргызстану', 'slow travel in Kyrgyzstan', 'Кыргызстандагы жай саякат'],
    navLabel: ['Навигация', 'Navigation', 'Багыттоо'],
    changeLanguage: ['Сменить язык', 'Change language', 'Тилди өзгөртүү'],
    searchButton: ['Поиск', 'Search', 'Издөө'],
    close: ['Закрыть', 'Close', 'Жабуу'],
    mapAria: ['Карта регионов Кыргызстана', 'Map of Kyrgyzstan regions', 'Кыргызстандын аймактарынын картасы'],
    aboutHeading: ['Кыргызстан без спешки', 'Kyrgyzstan at your own pace', 'Кыргызстанды шашпай кыдырыңыз'],
    admin: ['Админ-панель ↗', 'Admin panel ↗', 'Админ-панель ↗'],
    chatPlaceholder: ['Спросите о месте или туре…', 'Ask about a place or tour…', 'Жер же тур жөнүндө сураңыз…'],
    chatSend: ['Отправить', 'Send', 'Жөнөтүү'],
    quickSonKul: ['Сон-Куль', 'Son-Kul', 'Соң-Көл'],
    quickBook: ['Как забронировать?', 'How to book?', 'Кантип брондосо болот?'],
    quickRegions: ['Регионы', 'Regions', 'Аймактар'],
    quickContacts: ['Контакты', 'Contacts', 'Байланыш'],
    openChat: ['Помощник по поездке', 'Travel assistant', 'Саякат боюнча жардамчы'],
    openMenu: ['Открыть меню', 'Open menu', 'Менюну ачуу'],
    lightMode: ['Переключить лёгкий режим анимаций', 'Toggle reduced motion', 'Жеңил анимация режимин которуу'],
  };
  const TERM_TRANSLATIONS = {
    'Issyk-Kul': ['Иссык-Куль', 'Issyk-Kul', 'Ысык-Көл'],
    Naryn: ['Нарын', 'Naryn', 'Нарын'],
    Osh: ['Ош', 'Osh', 'Ош'],
    Chuy: ['Чуй', 'Chuy', 'Чүй'],
    Talas: ['Талас', 'Talas', 'Талас'],
    Batken: ['Баткен', 'Batken', 'Баткен'],
    'Jalal-Abad': ['Джалал-Абад', 'Jalal-Abad', 'Жалал-Абад'],
    'Ala-Archa Gorge': ['Ущелье Ала-Арча', 'Ala-Archa Gorge', 'Ала-Арча капчыгайы'],
    'Son-Kul Lake': ['Озеро Сон-Куль', 'Son-Kul Lake', 'Соң-Көл'],
    'Jeti-Oguz Gorge': ['Ущелье Джети-Огуз', 'Jeti-Oguz Gorge', 'Жети-Өгүз капчыгайы'],
    'Tash Rabat': ['Таш-Рабат', 'Tash Rabat', 'Таш-Рабат'],
    'Lenin Peak': ['Пик Ленина', 'Lenin Peak', 'Ленин чокусу'],
    'Issyk-Kul Lake': ['Озеро Иссык-Куль', 'Issyk-Kul Lake', 'Ысык-Көл'],
    'Sulaiman-Too': ['Сулайман-Тоо', 'Sulaiman-Too', 'Сулайман-Тоо'],
    'Burana Tower': ['Башня Бурана', 'Burana Tower', 'Бурана мунарасы'],
    'Sary-Chelek': ['Сары-Челек', 'Sary-Chelek', 'Сары-Челек'],
    Arslanbob: ['Арсланбоб', 'Arslanbob', 'Арстанбап'],
    'Manas Ordo': ['Манас-Ордо', 'Manas Ordo', 'Манас-Ордо'],
    'Aigul-Tash': ['Айгуль-Таш', 'Aigul-Tash', 'Айгүл-Таш'],
    'Ala-Kul Lake Trek': ['Трек к озеру Ала-Куль', 'Ala-Kul Lake Trek', 'Ала-Көлгө жөө жүрүш'],
    'Naryn Nomad Horse Trek': ['Конный тур по Нарыну', 'Naryn Nomad Horse Trek', 'Нарын боюнча ат туру'],
    'Silk Road Caravan Journey': ['Путешествие по Шёлковому пути', 'Silk Road Caravan Journey', 'Жибек жолу боюнча саякат'],
    'Jeti-Oguz Red Rocks Hike': ['Поход к красным скалам Джети-Огуза', 'Jeti-Oguz Red Rocks Hike', 'Жети-Өгүздүн кызыл аскаларына жүрүш'],
    'Lenin Peak Expedition': ['Экспедиция на пик Ленина', 'Lenin Peak Expedition', 'Ленин чокусуна экспедиция'],
    'Issyk-Kul Bike Tour': ['Велотур вокруг Иссык-Куля', 'Issyk-Kul Bike Tour', 'Ысык-Көл айланасында велосипед туру'],
    Gorges: ['Ущелья', 'Gorges', 'Капчыгайлар'],
    Lakes: ['Озёра', 'Lakes', 'Көлдөр'],
    History: ['История', 'History', 'Тарых'],
    Mountains: ['Горы', 'Mountains', 'Тоолор'],
    Trekking: ['Треккинг', 'Trekking', 'Треккинг'],
    'Horse riding': ['Конные прогулки', 'Horse riding', 'Ат менен жүрүү'],
    Culture: ['Культура', 'Culture', 'Маданият'],
    Mountaineering: ['Альпинизм', 'Mountaineering', 'Альпинизм'],
    Cycling: ['Велосипедные туры', 'Cycling', 'Велосипед турлары'],
    Challenging: ['Сложный', 'Challenging', 'Татаал'],
    Moderate: ['Умеренный', 'Moderate', 'Орточо'],
    Light: ['Лёгкий', 'Light', 'Жеңил'],
    Easy: ['Лёгкий', 'Easy', 'Жеңил'],
    Extreme: ['Экстремальный', 'Extreme', 'Өтө татаал'],
  };
  const CONTENT_TRANSLATIONS = {
    '✨ Сезон 2027: скидка 15% за раннюю заявку': [
      '✨ Season 2027: 15% off for early bookings',
      '✨ 2027-сезон: эрте брондогондорго 15% арзандатуу',
    ],
    'Откройте дикое сердце Центральной Азии': [
      'Discover the wild heart of Central Asia',
      'Борбордук Азиянын жапайы жүрөгүн ачыңыз',
    ],
    'Горные озёра, юрты кочевников и история Шёлкового пути.': [
      'Mountain lakes, nomad yurts and the history of the Silk Road.',
      'Тоолуу көлдөр, көчмөндөрдүн боз үйлөрү жана Жибек жолунун тарыхы.',
    ],
    'Помогаем спланировать поездку по Кыргызстану: спокойные маршруты, проверенные гиды и места, в которые хочется возвращаться.': [
      'We help plan trips across Kyrgyzstan with thoughtful routes, trusted guides and places worth returning to.',
      'Кыргызстанга сапарды пландаштырууга жардам беребиз: жайлуу маршруттар, ишенимдүү гиддер жана кайра баргың келген жерлер.',
    ],
    'Мягкие маршруты, настоящие впечатления.': [
      'Gentle journeys, lasting memories.',
      'Жайлуу сапарлар, чыныгы таасирлер.',
    ],
    'Тёплое высокогорное озеро, сосновые ущелья, курорты и горные тропы вокруг Каракола.': [
      'A warm alpine lake, pine gorges, resorts and mountain trails around Karakol.',
      'Жылуу бийик тоолуу көл, карагайлуу капчыгайлар, эс алуу жайлары жана Караколдун тегерегиндеги тоо жолдору.',
    ],
    'Просторные пастбища, юрты Сон-Куля и древний караван-сарай Таш-Рабат.': [
      'Open pastures, Son-Kul yurts and the ancient Tash Rabat caravanserai.',
      'Кең жайлоолор, Соң-Көлдүн боз үйлөрү жана байыркы Таш-Рабат кербен сарайы.',
    ],
    'Южный город со священной горой Сулайман-Тоо и дорогами к Памиру.': [
      'A southern city with sacred Sulaiman-Too mountain and routes to the Pamirs.',
      'Ыйык Сулайман-Тоо тоосу жана Памирге кеткен жолдору бар түштүк шаар.',
    ],
    'Долина у Бишкека: ущелье Ала-Арча, минарет Бурана и виды на северный Тянь-Шань.': [
      'The valley near Bishkek: Ala-Archa Gorge, Burana Tower and views of the northern Tian Shan.',
      'Бишкектин жанындагы өрөөн: Ала-Арча капчыгайы, Бурана мунарасы жана Түндүк Теңир-Тоонун көрүнүштөрү.',
    ],
    'Западные горы, долина Таласа и мемориальный комплекс Манас-Ордо.': [
      'Western mountains, the Talas valley and the Manas-Ordo memorial complex.',
      'Батыш тоолору, Талас өрөөнү жана Манас-Ордо мемориалдык комплекси.',
    ],
    'Самый юго-западный регион: тёплые предгорья и цветок айгуль на горе Айгул-Таш.': [
      'The southwesternmost region, with warm foothills and the Aigul flower on Aigul-Tash mountain.',
      'Эң түштүк-батыш аймак: жылуу тоо этектери жана Айгүл-Таш тоосундагы айгүл гүлү.',
    ],
    'Ореховые леса Арсланбоба, заповедное озеро Сары-Челек и мягкий климат.': [
      'Arslanbob walnut forests, protected Sary-Chelek lake and a mild climate.',
      'Арсланбобдун жаңгак токойлору, коруктагы Сары-Челек көлү жана жумшак климат.',
    ],
    'Всего в 40 минутах от Бишкека начинается ущелье с хвойными лесами, ледниковыми реками и скалами, уходящими к Тянь-Шаню. Здесь приятно гулять летом, а зимой — кататься на лыжах или просто дышать горным воздухом.': [
      'Just 40 minutes from Bishkek, this gorge offers pine forests, glacial streams and snowy Tian Shan peaks — an easy day trip or a winter ski escape.',
      'Бишкектен 40 мүнөттүк жолдон кийин карагайлуу токойлору, мөңгү суулары жана Теңир-Тоого кеткен аскалары бар капчыгай башталат. Жайында сейилдөөгө, кышында лыжа тебүүгө же тоонун таза абасынан дем алууга сонун жер.',
    ],
    'Высокогорное озеро на 3 016 метрах, где летом пасутся табуны лошадей и стоят белые юрты чабанов. Ночью здесь особенно тихо, а небо кажется бесконечным — одно из самых атмосферных мест Кыргызстана.': [
      'A high-altitude lake at 3,016 m surrounded by summer pastures, grazing horses and traditional yurt camps. Nights are hushed and the stars feel close.',
      'Деңиз деңгээлинен 3 016 метр бийиктиктеги көлдүн айланасында жайкысын жылкылар жайылып, чабандардын ак боз үйлөрү тигилет. Түнкүсүн өзгөчө тынч болуп, асман чексиз көрүнөт.',
    ],
    'Долина у Каракола знаменита красно-охристыми скалами «Семь быков» и мягкими сосновыми склонами. Рядом протекает горная река, а неподалёку находится тёплый источник Алтын-Арашан.': [
      'Near Karakol, the valley is famous for its red sandstone Seven Bulls formation, pine-covered hills and the nearby Altyn-Arashan hot springs.',
      'Караколго жакын өрөөн «Жети-Өгүз» деп аталган кызыл аскалары жана карагайлуу капталдары менен белгилүү. Жанынан тоо дарыясы агат, ал эми жакын жерде Алтын-Арашан жылуу булагы бар.',
    ],
    'Каменный караван-сарай XV века на высоте 3 200 метров, где купцы и путешественники Шёлкового пути укрывались от горного ветра. Полуподземные галереи сохраняют прохладу даже в летний полдень.': [
      'A 15th-century stone caravanserai at 3,200 m where Silk Road traders sheltered from mountain winds. Its half-underground chambers stay cool even in summer.',
      'Деңиз деңгээлинен 3 200 метр бийиктиктеги XV кылымга таандык таш кербен сарайында Жибек жолунун соодагерлери тоо шамалынан баш калкалашкан. Жарым жер төлөдөгү бөлмөлөр жайдын аптабында да салкын болот.',
    ],
    'Один из самых красивых семитысячников Памира (7 134 м). Базовый лагерь на Ачик-Таше сам по себе достоин поездки: ледники, синие озёра и суровые вершины вокруг.': [
      'One of the most striking 7,000 m peaks of the Pamir (7,134 m). Even the approach to Achik-Tash base camp is worth the journey, with glaciers and turquoise lakes.',
      'Памирдеги эң кооз жети миң метрлик чокулардын бири (7 134 м). Ачик-Таш базалык лагеринин өзү да саякатка арзыйт: айланасында мөңгүлөр, көгүлтүр көлдөр жана бийик чокулар бар.',
    ],
    'Второе по величине высокогорное озеро мира никогда не замерзает. Мягкий климат, тёплая вода, тихие пляжи и вид на заснеженные хребты делают его идеальным местом для неспешного отдыха.': [
      'The world’s second-largest alpine lake never freezes. Gentle climate, warm water, quiet beaches and snowy ranges make it perfect for an unhurried stay.',
      'Дүйнөдөгү экинчи чоң бийик тоолуу көл эч качан тоңбойт. Жумшак климат, жылуу суу, тынч пляждар жана кар баскан тоо кыркалары жай эс алууга эң сонун шарт түзөт.',
    ],
    'Священная гора над Ошем, внесённая в список ЮНЕСКО. На её склонах — древние петроглифы, мечеть и смотровые площадки, с которых открывается мягкая панорама города и долины.': [
      'A UNESCO-listed sacred mountain overlooking Osh, with ancient petroglyphs, a mosque and viewpoints over the city and the valley below.',
      'Ош шаарынын үстүндөгү ЮНЕСКОнун тизмесине кирген ыйык тоо. Капталдарында байыркы таш сүрөттөрү, мечит жана шаар менен өрөөндү көрүүгө ыңгайлуу аянтчалар бар.',
    ],
    'Древний минарет XI–XV веков в Чуйской долине — последний сохранившийся памятник города Баласагун. Рядом — музей, каменные балбалы и тихие поля с видом на горы.': [
      'An 11th–15th century minaret in the Chuy Valley, the last remnant of ancient Balasagun, with a small museum and stone statues nearby.',
      'Чүй өрөөнүндөгү XI–XV кылымдарга таандык байыркы мунара — Баласагун шаарынын сакталып калган акыркы эстелиги. Жанында музей, таш балбалдар жана тоолор көрүнгөн тынч талаалар бар.',
    ],
    'Лесное озеро в биосферном заповеднике, окружённое каштанами и елями. Вода здесь прозрачная и прохладная, а вокруг проложены неспешные тропы к маленьким озёрам Ардам-Кол и Тор-Кол.': [
      'A forest lake inside a biosphere reserve, framed by walnut and spruce trees, with gentle trails to the smaller Aram-Kol and Tor-Kol lakes.',
      'Биосфералык коруктагы токой көлү жаңгак жана карагайлар менен курчалган. Суу тунук жана салкын, айланасында Ардам-Көл жана Тор-Көл чакан көлдөрүнө алып барган жолдор бар.',
    ],
    'Крупнейший в мире массив диких грецких орехов, тёплые горные деревни и несколько водопадов. Осенью лес становится золотым, а летом здесь приятно прятаться от жары в прохладной тени.': [
      'Home to the world’s largest wild walnut forest, mountain villages and waterfalls. Golden in autumn and refreshingly shaded in summer.',
      'Дүйнөдөгү эң чоң жапайы жаңгак токою, тоо айылдары жана шаркыратмалар ушул жерде. Күзүндө токой алтын түскө боёлуп, жайында салкын көлөкөсү ысыктан калкалайт.',
    ],
    'Мемориальный комплекс в Таласе, связанный с легендой о Манасе. Белые купола, горный фон и тихий музей создают спокойное место для знакомства с эпосом и историей региона.': [
      'A memorial complex in Talas dedicated to the Manas epic, with white domes against the mountains and a quiet museum of regional history.',
      'Таластагы Манас эпосу менен байланышкан мемориалдык комплекс. Тоолордун фонундагы ак күмбөздөр жана тынч музей аймактын тарыхы менен эпосун таанытат.',
    ],
    'Гора в Баткене, где весной распускается редкий цветок айгуль — символ Кыргызстана. Подъём несложный, а с вершины открываются широкие виды на предгорья и долины.': [
      'A mountain in Batken where the rare Aigul flower blooms each spring, a symbol of Kyrgyzstan. The hike is gentle and opens onto wide valley views.',
      'Баткендеги бул тоодо жыл сайын жазында Кыргызстандын символу болгон сейрек айгүл гүлү ачылат. Чокуга чыгуу жеңил, андан тоо этектери менен өрөөндөр кеңири көрүнөт.',
    ],
    'Маршрут через перевал к альпийскому озеру Ала-Кол с ночёвкой в палатках и видами на ледники. Подходит для тех, кто уже привык к горным походам.': [
      'A ridge crossing to the alpine Ala-Kul Lake with overnight camps and glacier views, suited to hikers with mountain experience.',
      'Ала-Көл бийик тоолуу көлүнө ашуу аркылуу барган маршрут. Жолдо чатырда түнөп, мөңгүлөрдү көрүүгө болот. Тоого чыгууга көнгөн саякатчыларга ылайыктуу.',
    ],
    'Неспешный конный путь по пастбищам Нарына и берегам Сон-Куля с остановками в юртовых лагерях и знакомством с бытом кочевников.': [
      'A gentle horse ride across Naryn pastures and the shores of Son-Kul, with overnight stays in yurt camps.',
      'Нарын жайлоолору жана Соң-Көлдүн жээктери аркылуу жай жүргөн ат сапары. Жолдо боз үй лагерлерине токтоп, көчмөндөрдүн турмушу менен таанышасыз.',
    ],
    'Спокойное путешествие по следам Шёлкового пути: Таш-Рабат, древние дороги, чайные остановки и тёплые вечера у костра.': [
      'An unhurried Silk Road journey through Tash Rabat, old caravan tracks, tea stops and quiet evenings by the fire.',
      'Жибек жолунун изи менен жай саякат: Таш-Рабат, байыркы кербен жолдору, чай ичип эс алуу жана от жанындагы жылуу кечтер.',
    ],
    'Короткая прогулка среди красных скал «Семь быков» и сосновых склонов ущелья, с возможностью добавить источник Алтын-Арашан.': [
      'An easy walk among the red Seven Bulls rocks and pine slopes, with an optional visit to Altyn-Arashan hot springs.',
      '«Жети-Өгүз» кызыл аскалары менен капчыгайдын карагайлуу капталдарында жеңил сейилдөө. Кааласаңыз, Алтын-Арашан булагына да барсаңыз болот.',
    ],
    'Многодневная экспедиция к одному из красивейших семитысячников Памира через базовый лагерь Ачик-Таш. Только для подготовленных альпинистов.': [
      'A multi-day expedition to one of the Pamir’s most beautiful 7,000 m peaks via Achik-Tash base camp. For experienced climbers only.',
      'Ачик-Таш базалык лагери аркылуу Памирдин эң кооз жети миң метрлик чокуларынын бирине көп күндүк экспедиция. Даярдыгы бар альпинисттер үчүн гана.',
    ],
    'Велосипедное кольцо вдоль берега Issyk-Kul с остановками у пляжей, тихих горных деревень и смотровых точек.': [
      'A cycling loop along the shore of Issyk-Kul with stops at quiet beaches, villages and scenic viewpoints.',
      'Ысык-Көлдүн жээгин бойлой велосипед менен айланып, тынч пляждарга, тоо айылдарына жана кооз көрүнүш аянтчаларына токтойсуз.',
    ],
    'Kyrgyzstan in 3 days': ['Kyrgyzstan in 3 days', 'Кыргызстанды 3 күндө'],
    '7 days around Issyk-Kul': ['7 days around Issyk-Kul', 'Ысык-Көл айланасында 7 күн'],
    'Ethno tour: Naryn and Osh': ['Ethno tour: Naryn and Osh', 'Этнотур: Нарын жана Ош'],
    'Bishkek and Ala-Archa': ['Bishkek and Ala-Archa', 'Бишкек жана Ала-Арча'],
    'Burana and Issyk-Kul': ['Burana and Issyk-Kul', 'Бурана жана Ысык-Көл'],
    'Return to Bishkek': ['Return to Bishkek', 'Бишкекке кайтуу'],
    'Bishkek to Cholpon-Ata': ['Bishkek to Cholpon-Ata', 'Бишкектен Чолпон-Атага'],
    'Cholpon-Ata': ['Cholpon-Ata', 'Чолпон-Ата'],
    Karakol: ['Karakol', 'Каракол'],
    'Altyn-Arashan': ['Altyn-Arashan', 'Алтын-Арашан'],
    'Jeti-Oguz': ['Jeti-Oguz', 'Жети-Өгүз'],
    'South shore': ['South shore', 'Түштүк жээк'],
    Return: ['Return', 'Кайтуу'],
    'Kochkor crafts': ['Kochkor crafts', 'Кочкор кол өнөрчүлүгү'],
    'Son-Kul yurts': ['Son-Kul yurts', 'Соң-Көлдүн боз үйлөрү'],
    'Tash Rabat': ['Tash Rabat', 'Таш-Рабат'],
    'Road to the south': ['Дорога на юг', 'Түштүккө жол'],
    Uzgen: ['Uzgen', 'Өзгөн'],
    'Osh and Sulaiman-Too': ['Osh and Sulaiman-Too', 'Ош жана Сулайман-Тоо'],
    'Local guides': ['Local guides', 'Жергиликтүү гиддер'],
    'English and Russian speaking guides who know the mountains and the quiet places.': [
      'English- and Russian-speaking guides who know the mountains and quiet places.',
      'Тоолорду жана тынч жерлерди жакшы билген англисче жана орусча сүйлөгөн гиддер.',
    ],
    '4x4 drivers': ['4x4 drivers', 'Жол тандабас унаалардын айдоочулары'],
    'Comfortable transfers and confident driving on mountain roads.': [
      'Comfortable transfers and experienced driving on mountain roads.',
      'Ыңгайлуу трансферлер жана тоо жолдорунда тажрыйбалуу айдоо.',
    ],
    'Yurt camps & guesthouses': ['Yurt camps & guesthouses', 'Боз үй лагерлери жана конок үйлөрү'],
    'Community-based stays with warm hospitality and home-cooked food.': [
      'Community-run stays with warm hospitality and home-cooked food.',
      'Меймандос кабыл алуу жана үй тамагы бар жергиликтүү конок жайлары.',
    ],
    'Visa and entry': ['Visa and entry', 'Виза жана өлкөгө кирүү'],
    'Rules depend on citizenship. Check the Ministry of Foreign Affairs before travel.': [
      'Rules depend on citizenship. Check the Ministry of Foreign Affairs before travelling.',
      'Эрежелер жарандыкка жараша болот. Сапар алдында Тышкы иштер министрлигинин маалыматын текшериңиз.',
    ],
    Transport: ['Transport', 'Унаа'],
    'Marshrutkas, taxis and car rental. Mountain roads may close in winter.': [
      'Minibuses, taxis and car rentals are available. Mountain roads may close in winter.',
      'Маршруткалар, таксилер жана унаа ижарасы бар. Кышында тоо жолдору жабылышы мүмкүн.',
    ],
    'SIM, money, cards': ['SIM, money, cards', 'SIM-карта, акча жана карталар'],
    'Buy a local SIM with your passport. Carry cash outside cities.': [
      'Buy a local SIM with your passport. Carry cash outside cities.',
      'Паспортуңуз менен жергиликтүү SIM-карта алыңыз. Шаардан тышкары накталай акча алып жүрүңүз.',
    ],
    'Altitude sickness': ['Altitude sickness', 'Бийиктик оорусу'],
    'Ascend gradually. Descend and seek help if symptoms are severe.': [
      'Ascend gradually. Descend and seek help if symptoms are severe.',
      'Бийиктикке акырын көтөрүлүңүз. Белгилер күчтүү болсо, ылдый түшүп жардамга кайрылыңыз.',
    ],
  };
  const CONTENT_TRANSLATIONS_RU = {
    'Kyrgyzstan in 3 days': 'Кыргызстан за 3 дня',
    '7 days around Issyk-Kul': '7 дней вокруг Иссык-Куля',
    'Ethno tour: Naryn and Osh': 'Этнотур: Нарын и Ош',
    'Bishkek and Ala-Archa': 'Бишкек и Ала-Арча',
    'Burana and Issyk-Kul': 'Бурана и Иссык-Куль',
    'Return to Bishkek': 'Возвращение в Бишкек',
    'Bishkek to Cholpon-Ata': 'Из Бишкека в Чолпон-Ату',
    'Cholpon-Ata': 'Чолпон-Ата',
    Karakol: 'Каракол',
    'Altyn-Arashan': 'Алтын-Арашан',
    'Jeti-Oguz': 'Джети-Огуз',
    'South shore': 'Южный берег',
    Return: 'Возвращение',
    'Kochkor crafts': 'Ремёсла Кочкора',
    'Son-Kul yurts': 'Юрты Сон-Куля',
    Naryn: 'Нарын',
    'Tash Rabat': 'Таш-Рабат',
    'Road to the south': 'Дорога на юг',
    Uzgen: 'Узген',
    'Osh and Sulaiman-Too': 'Ош и Сулайман-Тоо',
    'Local guides': 'Местные гиды',
    'English and Russian speaking guides who know the mountains and the quiet places.': 'Гиды, говорящие по-английски и по-русски и знающие горы и тихие места.',
    '4x4 drivers': 'Водители внедорожников',
    'Comfortable transfers and confident driving on mountain roads.': 'Комфортные трансферы и уверенное вождение по горным дорогам.',
    'Yurt camps & guesthouses': 'Юрточные лагеря и гостевые дома',
    'Community-based stays with warm hospitality and home-cooked food.': 'Гостевые дома с тёплым приёмом и домашней кухней.',
    'Visa and entry': 'Виза и въезд',
    'Rules depend on citizenship. Check the Ministry of Foreign Affairs before travel.': 'Правила зависят от гражданства. Перед поездкой проверьте информацию на сайте Министерства иностранных дел.',
    Transport: 'Транспорт',
    'Marshrutkas, taxis and car rental. Mountain roads may close in winter.': 'Маршрутки, такси и аренда автомобилей. Зимой горные дороги могут быть закрыты.',
    'SIM, money, cards': 'SIM-карта, наличные и карты',
    'Buy a local SIM with your passport. Carry cash outside cities.': 'Купите местную SIM-карту по паспорту. За пределами городов берите наличные.',
    'Altitude sickness': 'Горная болезнь',
    'Ascend gradually. Descend and seek help if symptoms are severe.': 'Поднимайтесь постепенно. При сильных симптомах спуститесь ниже и обратитесь за помощью.',
  };
  const languageIndex = () => LANGUAGES[langIndex];
  const t = (k) => (L[k] || [])[langIndex] || (L[k] || [])[0] || '';
  const localized = (obj, key) => {
    if (!obj) return '';
    const code = languageIndex().code;
    const value = obj[`${key}_${code}`] || (code === 'en' && obj[`${key}_en`]) ||
      (code === 'ky' && obj[`${key}_ky`]) || obj[key] || '';
    return (langIndex === 0 && CONTENT_TRANSLATIONS_RU[value]) ||
      (langIndex > 0 && CONTENT_TRANSLATIONS[value] && CONTENT_TRANSLATIONS[value][langIndex - 1]) ||
      (TERM_TRANSLATIONS[value] && TERM_TRANSLATIONS[value][langIndex]) || value;
  };
  const contentText = (value) => localized({ value }, 'value');

  let SITE = { settings: {}, places: [], regions: [], tours: [], itineraries: [], services: [], faq: [] };
  let langIndex = 0, all = 0, cat = 'All';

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
    $('motionToggle').title = t(lite ? 'liteTitleOn' : 'liteTitleOff');
    $('motionToggle').setAttribute('aria-label', t('lightMode'));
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
    if (localized(s, 'badge')) $('badge').textContent = localized(s, 'badge');
    $('heroTitle').textContent = localized(s, 'hero_title') || 'Kyrgyzstan';
    $('heroSub').textContent = localized(s, 'hero_sub');
    if (s.hero_image) $('heroImage').src = s.hero_image;
    $('aboutText').textContent = localized(s, 'about');
    $('footerNote').textContent = localized(s, 'footer_note');
    $('footerBrand').textContent = s.site_title || 'Kyrgyzstan Travel';
    $('footerContacts').textContent = [s.contact_phone, s.contact_email].filter(Boolean).join(' · ');
    if (s.contact_phone) $('whatsappLink').href = 'https://wa.me/?text=' + encodeURIComponent(s.contact_phone + ' — Kyrgyzstan Travel');
    if (s.contact_email) $('telegramLink').href = 'https://t.me/share/url?url=' + encodeURIComponent(location.origin) + '&text=' + encodeURIComponent(s.contact_email);
    document.title = (s.site_title || 'Kyrgyzstan Travel') + ' — ' + t('titleSuffix');
    document.querySelector('meta[name="description"]').content = t('metaDescription');
    $('aboutHeading').textContent = t('aboutHeading');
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
      cardHtml(localized(p, 'name'), `${localized(p, 'region')} · ${summaryOf(p)}`,
        placePhoto(p), '', `data-place="${i}"`)
    ).join('');
    $('all').hidden = !!all || SITE.places.length <= 5;
    observe();
  }

  function mapDraw() {
    const v = SITE.places.filter((p) => cat === 'All' || p.category === cat);
    const categories = ['All', ...new Set(SITE.places.map((p) => p.category).filter(Boolean))];
    $('filters').innerHTML = categories.map((c) =>
      `<button class="f" type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c === 'All' ? t('allCategories') : localized({ category: c }, 'category'))} ${SITE.places.filter((p) => c === 'All' || p.category === c).length}</button>`
    ).join(' ');
    const n = (r) => v.filter((p) => p.region === r).length;
    $('dots').innerHTML = SITE.regions.filter((r) => n(r.name)).map((r) =>
      `<circle cx="${Number(r.x) || 500}" cy="${Number(r.y) || 400}" r="7" data-region="${esc(r.name)}"><title>${esc(localized(r, 'name'))}</title></circle>`
    ).join('');
    $('regions').innerHTML = SITE.regions.map((r) => `
      <button class="region reveal" type="button" data-region="${esc(r.name)}">
        ${r.image ? `<div class="ph" style="aspect-ratio:16/9;border-radius:8px;overflow:hidden;margin-bottom:10px">${img(r.image, localized(r, 'name'))}</div>` : ''}
        <h3>📍 ${esc(localized(r, 'name'))}</h3>
        <small>${n(r.name)} ${t('locations')}</small>
      </button>`).join('');
    observe();
  }

  function tours(r = '', a = '') {
    const list = SITE.tours.map((x, i) => [x, i]).filter(([x]) =>
      (!r || x.region === r) && (!a || x.activity === a));
    $('found').textContent = t('found') + list.length;
    $('list').innerHTML = list.map(([x, i]) => cardHtml(
      localized(x, 'name'), `${localized(x, 'region')} · ${x.days} ${t('days')} · ${localized(x, 'difficulty')}`, tourPhoto(x),
      `<div class="row"><span class="price">${Number(x.price).toLocaleString('en-US')} USD</span>
       <button type="button" data-book="${esc(localized(x, 'name'))}">${t('book')}</button></div>`,
      `data-tour="${i}"`
    )).join('');
    observe();
  }

  function renderExtras() {
    $('plans').innerHTML = (SITE.itineraries || []).map((p) => {
      const title = Array.isArray(p) ? p[0] : p.title;
      const days = Array.isArray(p) ? p[1] : p.days;
      return `<details class="reveal"><summary>${esc(contentText(title))}</summary>
        <ol>${(days || []).map((d) => `<li>${esc(contentText(d))}</li>`).join('')}</ol>
        <button type="button" data-book="${esc(contentText(title))}">${t('book')}</button></details>`;
    }).join('');
    $('services').innerHTML = (SITE.services || []).map((s) => {
      const title = Array.isArray(s) ? s[0] : s.title;
      const desc = Array.isArray(s) ? s[1] : s.description;
      return `<article class="region reveal"><h3>${esc(contentText(title))}</h3><p>${esc(contentText(desc))}</p>
        <button type="button" style="margin-top:12px;padding:9px 16px;border-radius:999px;background:var(--alt);font-size:12px;font-weight:600" data-book="${esc(contentText(title))}">${t('book')}</button></article>`;
    }).join('');
    $('faq').innerHTML = (SITE.faq || []).map((f) => {
      const q = Array.isArray(f) ? f[0] : f.question;
      const a = Array.isArray(f) ? f[1] : f.answer;
      return `<details class="reveal"><summary>${esc(contentText(q))}</summary><p>${esc(contentText(a))}</p></details>`;
    }).join('');
    observe();
  }

  function lang() {
    const code = languageIndex().code;
    document.documentElement.lang = code;
    document.querySelectorAll('[data-i]').forEach((el) => { el.textContent = t(el.dataset.i); });
    $('lang').textContent = languageIndex().label + ' 🌐';
    $('lang').setAttribute('aria-label', t('changeLanguage'));
    $('nav').setAttribute('aria-label', t('navLabel'));
    $('nav').innerHTML = ['dest', 'toursNav', 'map', 'itin', 'serv', 'guide', 'about']
      .map((k) => `<a href="#${k === 'toursNav' ? 'tours' : k}">${t(k)}</a>`).join('');
    $('reg').innerHTML = `<option value="">${t('allRegions')}</option>` +
      SITE.regions.map((r) => `<option value="${esc(r.name)}">${esc(localized(r, 'name'))}</option>`).join('');
    $('act').innerHTML = `<option value="">${t('allActivities')}</option>` +
      [...new Set(SITE.tours.map((x) => x.activity).filter(Boolean))]
        .map((a) => `<option value="${esc(a)}">${esc(localized({ activity: a }, 'activity'))}</option>`).join('');
    $('chatText').placeholder = t('chatPlaceholder');
    $('chatForm').querySelector('button').setAttribute('aria-label', t('chatSend'));
    $('find').setAttribute('aria-label', t('searchButton'));
    $('close').setAttribute('aria-label', t('close'));
    $('chatFab').setAttribute('aria-label', t('openChat'));
    $('chatFab').title = t('openChat');
    $('chatPanel').setAttribute('aria-label', t('openChat'));
    $('chatClose').setAttribute('aria-label', t('close'));
    $('dlg').setAttribute('aria-label', t('read'));
    document.querySelector('#map svg').setAttribute('aria-label', t('mapAria'));
    $('heroImage').alt = languageIndex().code === 'ky' ? 'Кыргызстан' :
      (languageIndex().code === 'en' ? 'Kyrgyzstan' : 'Кыргызстан');
    document.querySelector('.admin-link').textContent = t('admin');
    renderHero();
    places();
    mapDraw();
    tours($('reg').value, $('act').value);
    renderExtras();
    renderChatQuick();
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
        `<button type="button" class="${i === 0 ? 'active' : ''}" data-g="${i}" aria-label="${t('photo')} ${i + 1}">${img(src, '')}</button>`
      ).join('')}</div>` : ''}`;
  }

  const descOf = (o) => localized(o, 'description') || summaryOf(o);
  function summaryOf(o) {
    const code = languageIndex().code;
    if (o[`summary_${code}`]) return localized(o, 'summary');
    if (code === 'en' && o.summary) return localized(o, 'summary');
    return localized(o, 'description') || localized(o, 'summary');
  }

  function detailPlace(i) {
    const p = SITE.places[i];
    if (!p) return;
    open(`<h3>${esc(localized(p, 'name'))}</h3>
      ${gallery(p.images && p.images.length ? p.images : [p.image], localized(p, 'name'))}
      <div class="meta-list"><span class="chip">📍 ${esc(localized(p, 'region'))}</span>${
        p.category ? `<span class="chip">${esc(localized(p, 'category'))}</span>` : ''}${
        summaryOf(p) ? `<span class="chip">${esc(summaryOf(p))}</span>` : ''}</div>
      <p>${esc(descOf(p))}</p>
      <button class="btn-primary" type="button" data-book="${esc(localized(p, 'name'))}"><span>${t('book')}</span></button>`);
  }

  function detailTour(i) {
    const x = SITE.tours[i];
    if (!x) return;
    const region = SITE.regions.find((r) => r.name === x.region) || {};
    open(`<h3>${esc(localized(x, 'name'))}</h3>
      ${gallery(x.images && x.images.length ? x.images : [tourPhoto(x)], localized(x, 'name'))}
      <div class="meta-list"><span class="chip">📍 ${esc(localized(x, 'region'))}</span>
        <span class="chip">${esc(localized(x, 'activity'))}</span><span class="chip">${x.days} ${t('days')}</span>
        <span class="chip">${esc(localized(x, 'difficulty'))}</span><span class="chip price">${Number(x.price).toLocaleString('en-US')} USD</span></div>
      <p>${esc(descOf(x) || localized(region, 'description'))}</p>
      <button class="btn-primary" type="button" data-book="${esc(localized(x, 'name'))}"><span>${t('book')}</span></button>`);
  }

  function detailRegion(name) {
    const r = SITE.regions.find((x) => x.name === name);
    if (!r) return;
    const list = SITE.places.filter((p) => p.region === name);
    open(`<h3>${esc(localized(r, 'name'))}</h3>
      ${gallery(r.images && r.images.length ? r.images : [r.image], localized(r, 'name'))}
      <p>${esc(localized(r, 'description'))}</p>
      ${list.map((p, i) => `<button class="mini-place" type="button" data-place="${SITE.places.indexOf(p)}">
        ${img(placePhoto(p), localized(p, 'name'))}<span><strong>${esc(localized(p, 'name'))}</strong><br><small>${esc(localized(p, 'category'))}</small></span>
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
        ? `<button class="mini-place" type="button" data-place="${i}">${img(placePhoto(p), localized(p, 'name'))}<strong>${esc(localized(p, 'name'))}</strong></button>` : '').join('');
      const tRes = SITE.tours.map((x, i) => hit(x.name + x.region + x.activity + x.description)
        ? `<button class="mini-place" type="button" data-tour="${i}">${img(tourPhoto(x), localized(x, 'name'))}<strong>${esc(localized(x, 'name'))}</strong></button>` : '').join('');
      const rRes = SITE.regions.map((r) => hit(r.name + r.description)
        ? `<p><button class="ghost" type="button" data-region="${esc(r.name)}">📍 ${esc(localized(r, 'name'))}</button></p>` : '').join('');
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
  $('lang').onclick = () => { langIndex = (langIndex + 1) % LANGUAGES.length; lang(); };
  $('find').onclick = find;
  $('motionToggle').onclick = () => {
    lite = !lite;
    localStorage.setItem('kt_lite', lite ? '1' : '0');
    applyLite();
    toast(t(lite ? 'liteOn' : 'liteOff'));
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
    if (/брон|заказ|заявк|book|contact|контакт|телефон|email|байланыш/.test(q) && !place && !tour) {
      answer = esc([s.contact_phone, s.contact_email].filter(Boolean).join(' · ') || t('chatFallback')) +
        ` <button type="button" data-chat-book="${esc(t('question'))}">${esc(t('book'))}</button>`;
    } else if (place) {
      const i = SITE.places.indexOf(place);
      answer = `<strong>${esc(localized(place, 'name'))}</strong> (${esc(localized(place, 'region'))}) — ${esc(descOf(place).slice(0, 220))}` +
        ` <button type="button" data-chat-place="${i}">${esc(t('chatMore'))}</button>`;
    } else if (tour) {
      const i = SITE.tours.indexOf(tour);
      answer = `<strong>${esc(localized(tour, 'name'))}</strong> — ${tour.days} ${t('days')}, ${Number(tour.price).toLocaleString('en-US')} USD. ${esc(descOf(tour).slice(0, 200))}` +
        ` <button type="button" data-chat-tour="${i}">${esc(t('chatMore'))}</button>`;
    } else if (/област|регион|region|облуст|аймак/.test(q)) {
      answer = esc(t('chooseRegion')) + '<br>' +
        SITE.regions.map((r) => `<button type="button" data-region="${esc(r.name)}">${esc(localized(r, 'name'))}</button>`).join(' ');
    } else {
      const region = SITE.regions.find((r) => r.name.toLowerCase().includes(q));
      if (region) answer = `<strong>${esc(localized(region, 'name'))}</strong> — ${esc(localized(region, 'description'))}`;
      else if (faq) answer = `<strong>${esc(contentText(faq[0]))}</strong> — ${esc(contentText(faq[1]))}`;
      else answer = esc(t('chatFallback'));
    }
    chatBubble(answer);
  }

  function chatQuickOptions() {
    const code = languageIndex().code;
    return [
      [t('quickSonKul'), code === 'ru' ? 'Сон-Куль' : 'Son-Kul'],
      [t('quickBook'), code === 'ru' ? 'забронировать' : (code === 'ky' ? 'брондоо' : 'book')],
      [t('quickRegions'), code === 'ru' ? 'Области' : (code === 'ky' ? 'аймактар' : 'Regions')],
      [t('quickContacts'), code === 'ru' ? 'контакты' : (code === 'ky' ? 'байланыш' : 'contact')],
    ];
  }

  function renderChatQuick() {
    $('chatQuick').innerHTML = chatQuickOptions().map(([label], i) =>
      `<button type="button" data-chat-quick="${i}">${esc(label)}</button>`).join('');
  }

  function chatInit() {
    renderChatQuick();
    $('chatQuick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-chat-quick]');
      if (b) chatAsk(chatQuickOptions()[Number(b.dataset.chatQuick)][1]);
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
      toast(t('loadError'));
    }
    lang();
    chatInit();
    observe();
  }
  init();
})();
