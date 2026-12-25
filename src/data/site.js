export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://lab-tk.ru').replace(/\/$/, '')
export const img = (name) => `${import.meta.env.BASE_URL}img/${name}`
export const doc = (name) => `${import.meta.env.BASE_URL}docs/${name}`

export const site = {
  name: 'Тест Качества',
  legalName: 'ООО «Тест Качества»',
  tagline: 'Независимый испытательный центр',
  description: 'Аккредитованный испытательный центр в Москве: испытания пищевой продукции, БАД, зерна, кормов, косметики, ГМО, сроки годности, производственный контроль. Для юридических лиц и ИП.',
  phone: { label: '+7 (495) 133-72-54', href: '+74951337254' },
  email: 'labtk@yandex.ru',
  address: { street: 'ул. Салтыковская, д. 8, пом. 106', locality: 'Москва', region: 'Москва', postalCode: '111672', country: 'RU' },
  addressLine: '111672, г. Москва, ул. Салтыковская, д. 8, пом. 106',
  hours: 'Пн–Пт с 10 до 18:00',
  samplesHours: 'Пн–Чт с 10:00 до 15:00. Пятница — не приёмный день',
  accreditation: 'Аттестат аккредитации № РОСС RU.0001.21ПГ10',
  registry: 'Единый реестр ИЛ Таможенного союза № 295',
  mapUrl: 'https://yandex.ru/maps/?text=' + encodeURIComponent('г. Москва, ул. Салтыковская, д. 8'),
  formEndpoint: import.meta.env.VITE_FORM_ENDPOINT || '',
}

// Услуги: порядок и подписи — как на главной старого сайта; картинки — те же карточки.
export const services = [
  { slug: 'ispitanie-na-gmo', name: 'Испытания на ГМО', text: 'Исследования на предмет наличия ГМО в пищевых продуктах, кормах, БАДах и др.', img: 's-gmo.webp' },
  { slug: 'ispitaniya-produkcii', name: 'Испытания продукции', text: 'Для декларирования, сертификации и регистрации продукции', img: 's-produkcii.webp' },
  { slug: 'ispitaniya-bad', name: 'Испытания БАД', text: 'Проведение испытания БАД с целью оценки безопасности и эффективности продукта', img: 's-bad.webp' },
  { slug: 'proizvodstvennii-kontrol', name: 'Производственный контроль', text: 'Контроль за соблюдением санитарно-эпидемиологических требований', img: 's-kontrol.webp' },
  { slug: 'ispitaniya-produkcii-obschepita', name: 'Испытания продукции общепита', text: 'Отбор, подготовка и контроль проб продукции общественного питания', img: 's-obschepit.webp' },
  { slug: 'issledovanie-pischevih-produktov', name: 'Исследование пищевых продуктов', text: 'Контроль качества сырья и оценка санитарно-гигиенических условий их изготовления', img: 's-pischevye.webp' },
  { slug: 'ispitaniya-parfyumerno-kosmeticheskoi-produkcii', name: 'Испытания парфюмерно-косметической продукции', text: 'Определение требований к составу и маркировке, испытания по показателям безопасности', img: 's-kosmetika.webp' },
  { slug: 'ekspertiza-kormov-kombikormov-kormovih-dobavok', name: 'Экспертиза кормов, комбикормов и добавок', text: 'Экспертиза безопасности и оценка качества кормов и кормовых добавок', img: 's-korma.webp' },
  { slug: 'obosnovanie-srokov-godnosti', name: 'Обоснование сроков годности', text: 'Полная оценка, обоснование и подтверждение сроков годности продукции', img: 's-sroki.webp' },
  { slug: 'ispitaniya-zerna', name: 'Испытания зерна', text: 'Спектр испытаний для определения соответствия зерна установленным нормам', img: 's-zerno.webp' },
  { slug: 'slichitelnie-ispitaniya', name: 'Сличительные испытания', text: 'Проведение и оценка качества испытаний одинаковых объектов по одним и тем же показателям', img: 's-slichitelnye.webp' },
]
export const extraServices = [{ slug: 'otbor-obrazcov-prob-produkcii', name: 'Отбор образцов (проб) продукции', text: 'Отбор и доставка образцов продукции в испытательный центр', img: 'about.webp' }]

// Цифры — из счётчиков главной страницы старого сайта (значения data-to-value).
export const facts = [
  { pre: 'более', value: 900, suffix: '', label: 'апробированных методик' },
  { pre: 'работаем с', value: 2013, suffix: ' г.', label: 'надёжно и эффективно', plain: true },
  { pre: 'более', value: 1000000, suffix: '', label: 'исследований проведено' },
  { pre: 'аккредитация на', value: 100, suffix: ' %', label: 'пищевой продукции' },
]

export const why = ['Аккредитованная лаборатория', 'Без посредников', 'Полная конфиденциальность', 'Гарантия результата', 'Минимальные сроки исполнения', 'Высокий уровень профессионализма']

export const departments = ['Микробиологическая лаборатория', 'Аналитическая лаборатория', 'Отдел физико-химических испытаний', 'Отдел элементного анализа и радиологии', 'Отдел хроматографии']

export const partners = [
  [1, 'Черкизово'], [2, 'Рублёвский'], [3, 'Фармстандарт'], [4, 'Вертекс'], [5, 'Nutricia'], [6, 'Азбука вкуса'],
  [7, 'Красногорсклексредства'], [9, 'Ближние Горки'], [10, 'Фили Бейкер'], [11, 'Arnebia'],
]

export const news = [
  { slug: 'news1', date: '15.09.2022' },
  { slug: 'news2', date: '15.09.2022' },
  { slug: 'news3', date: '15.09.2022' },
]
