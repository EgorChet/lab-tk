# Тест Качества — сайт (lab-tk)

Пересборка lab-tk.ru по архиву Wayback (контент и картинки — в `source/`). Vue 3 + vite-ssg, статический деплой на GitHub Pages.

## Команды
```bash
npm install
npm run dev      # разработка
npm run build    # контент (source → src/data/pages/<slug>.json) + SSG + sitemap/robots/llms.txt
```

## Переменные (GitHub → Settings → Variables)
- `CUSTOM_DOMAIN` — боевой домен (даёт base `/`, CNAME, canonical)
- `VITE_FORM_ENDPOINT` — endpoint формы (JSON POST). Без него форма открывает mailto
- `VITE_YM_ID` — ID Яндекс Метрики (счётчик включается только с ним)
- `GOOGLE_VERIFICATION`, `YANDEX_VERIFICATION` — мета-теги верификации

## Цели Метрики
`lead_form` (отправка формы), источник визита (utm, yclid, реферер) уходит на сервер вместе с заявкой; в письме без сервера он написан словами: «Откуда пришли: …».

## Что нужно от клиента
Политика обработки персональных данных (в архиве нет), ИНН/ОГРН, недостающие сканы (аккредитация, лицензия-3, фото), цены при желании публиковать.
