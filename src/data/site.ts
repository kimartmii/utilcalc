// Единый конфиг проекта: перед выкладкой на домен заполни поля ниже.
export const SITE = {
  brandName: 'АвтоУтиль',
  tagline: 'Калькулятор утильсбора и растаможки авто 2026–2027',
  domain: 'https://utilcalc.ru',
  email: 'contact@utilcalc.ru',

  // Юридический минимум для РФ (152-ФЗ и требования РСЯ): впиши свои данные перед публикацией
  owner: {
    status: 'Самозанятый (плательщик НПД)',
    fullName: '[Укажите ФИО самозанятого]',
    inn: '[Укажите ИНН 12 цифр]',
  },

  // Аналитика: впиши номер счётчика Яндекс Метрики (0 = выключено в локальной сборке)
  yandexMetrikaId: 0,

  // Монетизация РСЯ: впиши ID блоков из кабинета РСЯ (пусто = аккуратная заглушка в dev / скрыто в prod)
  rsya: {
    showPlaceholdersInDev: true,
    blockTop: '',     // например: 'R-A-1234567-1'
    blockMid: '',     // например: 'R-A-1234567-2'
    blockBottom: '',  // например: 'R-A-1234567-3'
  },

  // Партнёрские ссылки Пампаду (площадка utilcalc, siteId=31354, работают с самозанятыми)
  affiliates: {
    osago: {
      enabled: true,
      title: 'Рассчитать ОСАГО на ввозимое авто',
      subtitle: 'Сравнение страховых компаний онлайн за 2 минуты, полис сразу на почту',
      cta: 'Узнать цену ОСАГО',
      url: 'https://b2c.pampadu.ru/index.html#e36dc892-b23e-47e1-8481-574eeb568ff5',
      badge: 'Реклама · ОСАГО',
    },
    kasko: {
      enabled: true,
      title: 'КАСКО на авто онлайн (ВСК)',
      subtitle: 'Расчёт защиты от угона и ущерба для нового или пригнанного авто',
      cta: 'Рассчитать КАСКО',
      url: 'https://trk.ppdu.ru/click/MD85NJ3n?erid=2SDnjeJfe47&siteId=31354',
      badge: 'Реклама · ВСК · erid: 2SDnjeJfe47',
    },
    autoLoan: {
      enabled: true,
      title: 'Автокредит на покупку и растаможку (Т-Банк)',
      subtitle: 'Онлайн-заявка за пару минут без визита в отделение и лишних справок',
      cta: 'Узнать условия',
      url: 'https://trk.ppdu.ru/click/eT4oMxTe?erid=2SDnjcbdEaL&siteId=31354',
      badge: 'Реклама · Т-Банк · erid: 2SDnjcbdEaL',
    },
  },
} as const;
