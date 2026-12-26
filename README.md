# Kyrgyzstan Travel — бэкенд

Рабочий бэкенд для фронтенда из `frontend.zip` (шаблоны `templates/`, статика `static/`).
Без внешних зависимостей: только стандартная библиотека Python 3.10+ (`http.server` + `sqlite3`).
Данные сохраняются в SQLite, поэтому заявки и отредактированные туры не пропадают после перезапуска.

## Запуск

```bat
run.bat
```

или в терминале:

```bash
python server.py
python server.py --host 0.0.0.0 --port 8000
```

После запуска:

| Адрес | Что это |
| --- | --- |
| `http://127.0.0.1:8000/` | Главная страница (`templates/index.html`) |
| `http://127.0.0.1:8000/admin` | Админ-панель (`templates/admin.html`) |
| `http://127.0.0.1:8000/api/health` | Проверка работы сервера |

Ключ администратора при первом запуске создаётся в `data/admin.key` (по умолчанию `kyrgyz-travel-2027`) и печатается в консоли.
Его можно переопределить переменной окружения `ADMIN_KEY` или файлом `ADMIN_KEY_FILE`.
Путь к БД — `data/travel.db`, переопределяется переменной `TRAVEL_DB`.

## API

Все ответы — JSON. Ошибки возвращаются как `{"error": "..."}` с подходящим HTTP-кодом.
Для административных маршрутов нужен заголовок `x-admin-key: <ключ>`.

| Метод | Маршрут | Доступ | Описание |
| --- | --- | --- | --- |
| `GET` | `/api/tours` | публичный | Массив туров вида `[название, регион, активность, дни, цена USD, сложность]` — ровно тот формат, который ждёт `static/js/app.js` |
| `PUT` | `/api/tours` | админ | Полная замена списка туров (JSON-массив или `{"tours": [...]}`), с валидацией полей |
| `POST` | `/api/requests` | публичный | Создание заявки из формы бронирования: `{item, name, contact, date, guests}` → `201 {"ok": true, "id": ...}` |
| `GET` | `/api/requests` | админ | Список заявок (по возрастанию `id`; фронтенд сам делает `.reverse()`), поля: `id, item, name, contact, date, guests, status, created` |
| `PATCH` | `/api/requests/<id>` | админ | Смена статуса `{ "status": "new" \| "in progress" \| "confirmed" \| "cancelled" }` |
| `GET` | `/api/health` | публичный | Статус сервера |
| `GET` | `/static/*` | публичный | Статические файлы с защитой от выхода за каталог `static/` |

### Примеры

```bash
# Создать заявку
curl -X POST http://127.0.0.1:8000/api/requests ^
  -H "Content-Type: application/json" ^
  -d "{\"item\":\"Ala-Kul Lake Trek\",\"name\":\"Аня\",\"contact\":\"+7 900 123-45-67\",\"date\":\"2027-07-15\",\"guests\":2}"

# Посмотреть заявки (админ)
curl http://127.0.0.1:8000/api/requests -H "x-admin-key: kyrgyz-travel-2027"

# Сменить статус заявки №1
curl -X PATCH http://127.0.0.1:8000/api/requests/1 ^
  -H "x-admin-key: kyrgyz-travel-2027" -H "Content-Type: application/json" ^
  -d "{\"status\":\"confirmed\"}"

# Сохранить туры
curl -X PUT http://127.0.0.1:8000/api/tours ^
  -H "x-admin-key: kyrgyz-travel-2027" -H "Content-Type: application/json" ^
  -d "[[\"Ala-Kul Lake Trek\",\"Issyk-Kul\",\"Trekking\",4,680,\"Challenging\"]]"
```

## Тесты

```bash
python test_api.py
```

Проверяют раздачу страниц и статики, все API-маршруты, авторизацию, валидацию и сохранение данных в SQLite.
