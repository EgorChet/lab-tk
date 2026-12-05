# NOTES — lab-tk.ru (Wayback 20250306)

## Business (5 sentences)
ООО «Тест Качества» — независимый аккредитованный испытательный центр (лаборатория) в Москве. Компания проводит лабораторные испытания продукции на соответствие требованиям безопасности (СанПиН, ЕСТ, ТР), включая пищевые продукты, БАД, зерно, корма, продукцию общепита и парфюмерно-косметические изделия, а также испытания на ГМО, обоснование сроков годности, производственный контроль, сличительные испытания и отбор проб. На сайте подчёркивается аккредитация Росаккредитации (аттестат № РОСС RU.0001.21ПГ10), включение в реестр Таможенного союза (№ 295) и лицензия на работу с возбудителями III–IV групп патогенности для микробиологии. Целевая аудитория — юридические лица и ИП (баннер «Работаем только с юридическими лицами и ИП»); частным лицам услуги через сайт не предлагаются. Контактная точка — Москва, ул. Салтыковская, д. 8, пом. 106, телефон +7 (495) 133-72-54, email labtk@yandex.ru.

## Stack / structure observed
- WordPress + Elementor / Elementor Pro + Jupiter X / Raven + ElementsKit + JetElements/JetBlog.
- Yoast SEO sitemap (`page-sitemap.xml`, `post-sitemap.xml`).
- WP Fastest Cache minified CSS.
- Forms via Elementor Pro Forms (lead / «Заказать исследование»).
- Language: `ru-RU` only (no EN pages in sitemap).

## Brand visuals
- Logo file: `logo-new.png` (+ cropped favicons `cropped-logo-new-*.png`).
- Dominant UI blues from Elementor CSS (`post-826.css`): `#009AE5`, `#038DD1`, `#2785D1`, `#1C3B6A`; neutrals `#1E1E1E`, `#3C3C3C`, `#656565`; soft panel `#F0F5FB` / `#F5F5F5`; white `#FFFFFF`.
- Fonts referenced in CSS/HTML: Roboto, Helvetica/sans-serif (theme defaults).
- Tone: corporate laboratory / B2B trust — accreditation, licenses, partner logos, service cards with stock-like photos.
- Home hero H1: «Аккредитованный испытательный центр «Тест Качества»».

## Weak / broken (honest)
- Heavy Elementor markup; many CSS/JS dependencies; large HTML (~175–180 KB home).
- Partner logo `alt` texts are generic (`logo1`…`logo10`), weak for accessibility/SEO.
- Duplicate chrome text (top bar / menus) repeated in DOM (header + sticky + footer + popups).
- Public prices not listed; conversion relies on forms.
- Several important media files referenced in HTML are **not recoverable from Wayback** (entrance photo `vhod.jpeg`, GMO/PCR/spisok scans, one pathogen license image, accreditation mark image with mangled filename starting with `-аккредитации…`).
- News cluster is thin (3 posts, all dated 15.09.2022) and regulatory, not company storytelling.
- Requisites ИНН/ОГРН not shown on captured pages.
- Live domain after the snapshot period has been reported as broken/misconfigured hosting; rebuild should not depend on live fetches.

## Analytics / secrets
- Yandex.Metrika and similar counters appear in raw HTML; **IDs were not copied into `site.json` / NOTES structured fields**. Do not paste counter IDs into the rebuilt public marketing copy unless the client reconfirms.
