"""Default editable content for Kyrgyzstan Travel.

Everything here is stored in SQLite on first launch and can be changed from /admin.
Photos are local files under static/img/ (Wikimedia Commons, free licenses).
"""

P = "/static/img/places/"
R = "/static/img/regions/"

SETTINGS = {
    "site_title": "Kyrgyzstan Travel",
    "badge": "✨ Сезон 2027: скидка 15% за раннюю заявку",
    "hero_title": "Откройте дикое сердце Центральной Азии",
    "hero_sub": "Горные озёра, юрты кочевников и история Шёлкового пути.",
    "hero_image": P + "son-kul-1.jpg",
    "about": "Помогаем спланировать поездку по Кыргызстану: спокойные маршруты, проверенные гиды и места, в которые хочется возвращаться.",
    "contact_phone": "+7 (800) 555-35-35",
    "contact_email": "hello@kyrgyzstan.travel",
    "footer_note": "Мягкие маршруты, настоящие впечатления.",
}

PLACES = [
    {
        "name": "Ala-Archa Gorge", "region": "Chuy", "category": "Gorges",
        "summary": "3,800 m. A day trip from Bishkek.",
        "description": "Всего в 40 минутах от Бишкека начинается ущелье с хвойными лесами, ледниковыми реками и скалами, уходящими к Тянь-Шаню. Здесь приятно гулять летом, а зимой — кататься на лыжах или просто дышать горным воздухом.",
        "description_en": "Just 40 minutes from Bishkek, this gorge offers pine forests, glacial streams and snowy Tian Shan peaks — an easy day trip or a winter ski escape.",
        "image": P + "ala-archa-1.jpg",
        "images": [P + "ala-archa-1.jpg", P + "ala-archa-2.jpg", P + "ala-archa-3.jpg"],
    },
    {
        "name": "Son-Kul Lake", "region": "Naryn", "category": "Lakes",
        "summary": "3,016 m. Summer pastures and yurts.",
        "description": "Высокогорное озеро на 3 016 метрах, где летом пасутся табуны лошадей и стоят белые юрты чабанов. Ночью здесь особенно тихо, а небо кажется бесконечным — одно из самых атмосферных мест Кыргызстана.",
        "description_en": "A high-altitude lake at 3,016 m surrounded by summer pastures, grazing horses and traditional yurt camps. Nights are hushed and the stars feel close.",
        "image": P + "son-kul-1.jpg",
        "images": [P + "son-kul-1.jpg", P + "son-kul-2.jpg", P + "son-kul-3.jpg"],
    },
    {
        "name": "Jeti-Oguz Gorge", "region": "Issyk-Kul", "category": "Gorges",
        "summary": "2,200 m. Red rock formations.",
        "description": "Долина у Каракола знаменита красно-охристыми скалами «Семь быков» и мягкими сосновыми склонами. Рядом протекает горная река, а неподалёку находится тёплый источник Алтын-Арашан.",
        "description_en": "Near Karakol, the valley is famous for its red sandstone Seven Bulls formation, pine-covered hills and the nearby Altyn-Arashan hot springs.",
        "image": P + "jeti-oguz-1.jpg",
        "images": [P + "jeti-oguz-1.jpg", P + "jeti-oguz-2.jpg", P + "jeti-oguz-3.jpg"],
    },
    {
        "name": "Tash Rabat", "region": "Naryn", "category": "History",
        "summary": "3,200 m. Stone caravanserai on the Silk Road.",
        "description": "Каменный караван-сарай XV века на высоте 3 200 метров, где купцы и путешественники Шёлкового пути укрывались от горного ветра. Полуподземные галереи сохраняют прохладу даже в летний полдень.",
        "description_en": "A 15th-century stone caravanserai at 3,200 m where Silk Road traders sheltered from mountain winds. Its half-underground chambers stay cool even in summer.",
        "image": P + "tash-rabat-1.jpg",
        "images": [P + "tash-rabat-1.jpg", P + "tash-rabat-2.jpg", P + "tash-rabat-3.jpg"],
    },
    {
        "name": "Lenin Peak", "region": "Osh", "category": "Mountains",
        "summary": "7,134 m. For experienced climbers.",
        "description": "Один из самых красивых семитысячников Памира (7 134 м). Базовый лагерь на Ачик-Таше сам по себе достоин поездки: ледники, синие озёра и суровые вершины вокруг.",
        "description_en": "One of the most striking 7,000 m peaks of the Pamir (7,134 m). Even the approach to Achik-Tash base camp is worth the journey, with glaciers and turquoise lakes.",
        "image": P + "lenin-peak-1.jpg",
        "images": [P + "lenin-peak-1.jpg"],
    },
    {
        "name": "Issyk-Kul Lake", "region": "Issyk-Kul", "category": "Lakes",
        "summary": "Beaches and mountain views.",
        "description": "Второе по величине высокогорное озеро мира никогда не замерзает. Мягкий климат, тёплая вода, тихие пляжи и вид на заснеженные хребты делают его идеальным местом для неспешного отдыха.",
        "description_en": "The world's second-largest alpine lake never freezes. Gentle climate, warm water, quiet beaches and snowy ranges make it perfect for an unhurried stay.",
        "image": P + "issyk-kul-1.jpg",
        "images": [P + "issyk-kul-1.jpg", P + "issyk-kul-2.jpg", P + "issyk-kul-3.jpg"],
    },
    {
        "name": "Sulaiman-Too", "region": "Osh", "category": "History",
        "summary": "Sacred mountain in Osh, UNESCO site.",
        "description": "Священная гора над Ошем, внесённая в список ЮНЕСКО. На её склонах — древние петроглифы, мечеть и смотровые площадки, с которых открывается мягкая панорама города и долины.",
        "description_en": "A UNESCO-listed sacred mountain overlooking Osh, with ancient petroglyphs, a mosque and viewpoints over the city and the valley below.",
        "image": P + "sulaiman-too-1.jpg",
        "images": [P + "sulaiman-too-1.jpg", P + "sulaiman-too-2.jpg", P + "sulaiman-too-3.jpg"],
    },
    {
        "name": "Burana Tower", "region": "Chuy", "category": "History",
        "summary": "Ancient minaret near Tokmok.",
        "description": "Древний минарет XI–XV веков в Чуйской долине — последний сохранившийся памятник города Баласагун. Рядом — музей, каменные балбалы и тихие поля с видом на горы.",
        "description_en": "An 11th–15th century minaret in the Chuy Valley, the last remnant of ancient Balasagun, with a small museum and stone statues nearby.",
        "image": P + "burana-1.jpg",
        "images": [P + "burana-1.jpg", P + "burana-2.jpg", P + "burana-3.jpg"],
    },
    {
        "name": "Sary-Chelek", "region": "Jalal-Abad", "category": "Lakes",
        "summary": "Lake in a nature reserve.",
        "description": "Лесное озеро в биосферном заповеднике, окружённое каштанами и елями. Вода здесь прозрачная и прохладная, а вокруг проложены неспешные тропы к маленьким озёрам Ардам-Кол и Тор-Кол.",
        "description_en": "A forest lake inside a biosphere reserve, framed by walnut and spruce trees, with gentle trails to the smaller Aram-Kol and Tor-Kol lakes.",
        "image": P + "sary-chelek-2.jpg",
        "images": [P + "sary-chelek-1.jpg", P + "sary-chelek-2.jpg", P + "sary-chelek-3.jpg"],
    },
    {
        "name": "Arslanbob", "region": "Jalal-Abad", "category": "Gorges",
        "summary": "Walnut forests and waterfalls.",
        "description": "Крупнейший в мире массив диких грецких орехов, тёплые горные деревни и несколько водопадов. Осенью лес становится золотым, а летом здесь приятно прятаться от жары в прохладной тени.",
        "description_en": "Home to the world's largest wild walnut forest, mountain villages and waterfalls. Golden in autumn and refreshingly shaded in summer.",
        "image": P + "arslanbob-1.jpg",
        "images": [P + "arslanbob-1.jpg", P + "arslanbob-2.jpg", P + "arslanbob-3.jpg"],
    },
    {
        "name": "Manas Ordo", "region": "Talas", "category": "History",
        "summary": "Cultural complex linked to the Manas epic.",
        "description": "Мемориальный комплекс в Таласе, связанный с легендой о Манасе. Белые купола, горный фон и тихий музей создают спокойное место для знакомства с эпосом и историей региона.",
        "description_en": "A memorial complex in Talas dedicated to the Manas epic, with white domes against the mountains and a quiet museum of regional history.",
        "image": P + "manas-ordo-1.jpg",
        "images": [P + "manas-ordo-1.jpg", P + "manas-ordo-2.jpg"],
    },
    {
        "name": "Aigul-Tash", "region": "Batken", "category": "Mountains",
        "summary": "Home of the rare Aigul flower.",
        "description": "Гора в Баткене, где весной распускается редкий цветок айгуль — символ Кыргызстана. Подъём несложный, а с вершины открываются широкие виды на предгорья и долины.",
        "description_en": "A mountain in Batken where the rare Aigul flower blooms each spring, a symbol of Kyrgyzstan. The hike is gentle and opens onto wide valley views.",
        "image": P + "aigul-tash-1.jpg",
        "images": [P + "aigul-tash-1.jpg", P + "aigul-tash-2.jpg", P + "aigul-tash-3.jpg"],
    },
]

REGIONS = [
    {"name": "Issyk-Kul", "x": 769, "y": 341,
     "description": "Тёплое высокогорное озеро, сосновые ущелья, курорты и горные тропы вокруг Каракола.",
     "image": P + "issyk-kul-1.jpg", "images": [P + "issyk-kul-1.jpg", P + "jeti-oguz-1.jpg", P + "issyk-kul-2.jpg"]},
    {"name": "Naryn", "x": 693, "y": 397,
     "description": "Просторные пастбища, юрты Сон-Куля и древний караван-сарай Таш-Рабат.",
     "image": R + "naryn.jpg", "images": [R + "naryn.jpg", P + "son-kul-1.jpg", P + "tash-rabat-1.jpg"]},
    {"name": "Osh", "x": 541, "y": 442,
     "description": "Южный город со священной горой Сулайман-Тоо и дорогами к Памиру.",
     "image": P + "sulaiman-too-1.jpg", "images": [P + "sulaiman-too-1.jpg", P + "sulaiman-too-2.jpg", P + "lenin-peak-1.jpg"]},
    {"name": "Chuy", "x": 632, "y": 325,
     "description": "Долина у Бишкека: ущелье Ала-Арча, минарет Бурана и виды на северный Тянь-Шань.",
     "image": R + "chuy.jpg", "images": [R + "chuy.jpg", P + "ala-archa-1.jpg", P + "burana-1.jpg"]},
    {"name": "Talas", "x": 475, "y": 341,
     "description": "Западные горы, долина Таласа и мемориальный комплекс Манас-Ордо.",
     "image": R + "talas.jpg", "images": [R + "talas.jpg", P + "manas-ordo-1.jpg"]},
    {"name": "Batken", "x": 440, "y": 467,
     "description": "Самый юго-западный регион: тёплые предгорья и цветок айгуль на горе Айгул-Таш.",
     "image": R + "batken.jpg", "images": [R + "batken.jpg", P + "aigul-tash-1.jpg", P + "aigul-tash-2.jpg"]},
    {"name": "Jalal-Abad", "x": 551, "y": 416,
     "description": "Ореховые леса Арсланбоба, заповедное озеро Сары-Челек и мягкий климат.",
     "image": R + "jalal-abad.jpg", "images": [R + "jalal-abad.jpg", P + "arslanbob-1.jpg", P + "sary-chelek-2.jpg"]},
]

# [name, region, activity, days, price, difficulty, description, description_en, images]
TOURS = [
    ["Ala-Kul Lake Trek", "Issyk-Kul", "Trekking", 4, 680, "Challenging",
     "Маршрут через перевал к альпийскому озеру Ала-Кол с ночёвкой в палатках и видами на ледники. Подходит для тех, кто уже привык к горным походам.",
     "A ridge crossing to the alpine Ala-Kul Lake with overnight camps and glacier views, suited to hikers with mountain experience.",
     [P + "issyk-kul-2.jpg", P + "issyk-kul-1.jpg", P + "jeti-oguz-3.jpg"]],
    ["Naryn Nomad Horse Trek", "Naryn", "Horse riding", 5, 520, "Moderate",
     "Неспешный конный путь по пастбищам Нарына и берегам Сон-Куля с остановками в юртовых лагерях и знакомством с бытом кочевников.",
     "A gentle horse ride across Naryn pastures and the shores of Son-Kul, with overnight stays in yurt camps.",
     [P + "son-kul-1.jpg", P + "son-kul-3.jpg", R + "naryn.jpg"]],
    ["Silk Road Caravan Journey", "Naryn", "Culture", 7, 890, "Light",
     "Спокойное путешествие по следам Шёлкового пути: Таш-Рабат, древние дороги, чайные остановки и тёплые вечера у костра.",
     "An unhurried Silk Road journey through Tash Rabat, old caravan tracks, tea stops and quiet evenings by the fire.",
     [P + "tash-rabat-1.jpg", P + "tash-rabat-2.jpg", P + "son-kul-2.jpg"]],
    ["Jeti-Oguz Red Rocks Hike", "Issyk-Kul", "Trekking", 2, 180, "Easy",
     "Короткая прогулка среди красных скал «Семь быков» и сосновых склонов ущелья, с возможностью добавить источник Алтын-Арашан.",
     "An easy walk among the red Seven Bulls rocks and pine slopes, with an optional visit to Altyn-Arashan hot springs.",
     [P + "jeti-oguz-1.jpg", P + "jeti-oguz-2.jpg", P + "jeti-oguz-3.jpg"]],
    ["Lenin Peak Expedition", "Osh", "Mountaineering", 18, 4200, "Extreme",
     "Многодневная экспедиция к одному из красивейших семитысячников Памира через базовый лагерь Ачик-Таш. Только для подготовленных альпинистов.",
     "A multi-day expedition to one of the Pamir's most beautiful 7,000 m peaks via Achik-Tash base camp. For experienced climbers only.",
     [P + "lenin-peak-1.jpg", P + "sulaiman-too-2.jpg"]],
    ["Issyk-Kul Bike Tour", "Issyk-Kul", "Cycling", 6, 750, "Moderate",
     "Велосипедное кольцо вдоль берега Issyk-Kul с остановками у пляжей, тихих горных деревень и смотровых точек.",
     "A cycling loop along the shore of Issyk-Kul with stops at quiet beaches, villages and scenic viewpoints.",
     [P + "issyk-kul-1.jpg", P + "issyk-kul-3.jpg", P + "jeti-oguz-2.jpg"]],
]

ITINERARIES = [
    ["Kyrgyzstan in 3 days", ["Bishkek and Ala-Archa", "Burana and Issyk-Kul", "Return to Bishkek"]],
    ["7 days around Issyk-Kul", ["Bishkek to Cholpon-Ata", "Cholpon-Ata", "Karakol", "Altyn-Arashan", "Jeti-Oguz", "South shore", "Return"]],
    ["Ethno tour: Naryn and Osh", ["Kochkor crafts", "Son-Kul yurts", "Naryn", "Tash Rabat", "Road to the south", "Uzgen", "Osh and Sulaiman-Too"]],
]

SERVICES = [
    ["Local guides", "English and Russian speaking guides who know the mountains and the quiet places."],
    ["4x4 drivers", "Comfortable transfers and confident driving on mountain roads."],
    ["Yurt camps & guesthouses", "Community-based stays with warm hospitality and home-cooked food."],
]

FAQ = [
    ["Visa and entry", "Rules depend on citizenship. Check the Ministry of Foreign Affairs before travel."],
    ["Transport", "Marshrutkas, taxis and car rental. Mountain roads may close in winter."],
    ["SIM, money, cards", "Buy a local SIM with your passport. Carry cash outside cities."],
    ["Altitude sickness", "Ascend gradually. Descend and seek help if symptoms are severe."],
]

DEFAULT_TOURS = TOURS

DEFAULT_CONTENT = {
    "settings": SETTINGS,
    "places": PLACES,
    "regions": REGIONS,
    "tours": TOURS,
    "itineraries": ITINERARIES,
    "services": SERVICES,
    "faq": FAQ,
}
