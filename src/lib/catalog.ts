import rawCars from '../data/cars.json';
import rawRates from '../data/rates.json';
import {
  calculateImport,
  type AgeBracket,
  type CalcResult,
  type CurrencyCode,
  type EngineType,
  type RatesMap,
} from './calculator';

export interface CarEntry {
  slug: string;
  brand: string;
  brandSlug: string;
  model: string;
  trim: string;
  country: 'Китай' | 'Корея' | 'Япония' | 'Европа';
  body: string;
  engineType: EngineType;
  volumeCc: number;
  powerHp: number;
  defaultAge: AgeBracket;
  defaultPrice: number;
  currency: CurrencyCode;
  popular: boolean;
  note: string;
}

export interface RatesPayload {
  source: string;
  cbrDate: string;
  updatedAt: string;
  rates: RatesMap;
}

export const CARS: CarEntry[] = rawCars as CarEntry[];
export const RATES_DATA: RatesPayload = rawRates as RatesPayload;

export const ENGINE_LABELS: Record<EngineType, string> = {
  ice: 'Бензин / Дизель (ДВС)',
  parallel_hybrid: 'Параллельный гибрид (PHEV)',
  erev: 'Последовательный гибрид (EREV)',
  ev: 'Электромобиль (EV)',
};

export const AGE_LABELS: Record<AgeBracket, string> = {
  under3: 'До 3 лет',
  '3to5': 'От 3 до 5 лет',
  over5: 'Старше 5 лет',
};

export interface CountryHub {
  slug: string;
  country: CarEntry['country'];
  fromLabel: string;
  currency: CurrencyCode;
  title: string;
  intro: string;
  tip: string;
}

export const COUNTRY_HUBS: CountryHub[] = [
  {
    slug: 'kitaya',
    country: 'Китай',
    fromLabel: 'из Китая',
    currency: 'CNY',
    title: 'Утильсбор и растаможка авто из Китая 2026–2027',
    intro:
      'Большинство новых машин из Китая ввозятся в возрасте до 3 лет (пошлина 48–54% или минимум в евро за см³). Главная развилка 2026–2027 — укладывается ли мощность в 160 л.с. (или 80 л.с. 30-мин мощности для гибридов EREV и электрокаров).',
    tip: 'В китайских версиях одного и того же мотора мощность часто на 15–30 л.с. выше российской (например, 181 л.с. вместо 150 л.с.) — проверяй цифру в кВт до оплаты инвойса.',
  },
  {
    slug: 'korei',
    country: 'Корея',
    fromLabel: 'из Кореи',
    currency: 'KRW',
    title: 'Утильсбор и растаможка авто из Кореи 2026–2027',
    intro:
      'Корейский рынок — главный источник проходных машин 3–5 лет с фиксированной пошлиной ЕТС по объёму. Дизели 2.2 CRDi (199–202 л.с.) попали под коммерческий сбор 3,5+ млн ₽, а версии 1.6 CRDi / 1.6–2.0 бензин до 160 л.с. по-прежнему проходят за 5 200 ₽.',
    tip: 'У корейских 2.0 л седанов (Sonata, K5) часто заявлено ровно 160 л.с. — сверяй кВт по VIN, чтобы не вылететь за границу 117,68 кВт.',
  },
  {
    slug: 'yaponii',
    country: 'Япония',
    fromLabel: 'из Японии',
    currency: 'JPY',
    title: 'Утильсбор и растаможка авто из Японии 2026–2027',
    intro:
      'Япония остаётся самым выгодным направлением по таможне: огромный выбор компактных моторов до 1 000–1 500 см³ (ставка ЕТС 1,5–1,7 €/см³) и атмосферных 2.0 до 156 л.с. с льготным утильсбором 5 200 ₽.',
    tip: 'Внимательно проверяй аукционные версии 2.0 (RAV4/Harrier 171 л.с. и Prado 2.7 163 л.с.) — лишние 3–11 л.с. сверх 160 л.с. переводят машину на коммерческую шкалу.',
  },
  {
    slug: 'evropy',
    country: 'Европа',
    fromLabel: 'из Европы',
    currency: 'EUR',
    title: 'Утильсбор и растаможка авто из Европы 2026–2027',
    intro:
      'Из Европы выгоднее всего везти проходные авто 3–5 лет с моторами 1.4–1.5 TSI / 1.5 dCi / 1.5 BlueHDi и 2.0 TDI на 150 л.с. (льготный утильсбор 5 200 ₽). Премиум свыше 160 л.с. (BMW, Audi, Mercedes, Porsche) идёт по коммерческой сетке с ростом +10% в 2027 году.',
    tip: 'Для расчёта растаможки из Европы ориентируйся на нетто-цену (без европейского НДС 19% при возврате по экспортной декларации) — в возрасте 3–5 лет пошлина зависит только от объёма ДВС.',
  },
];

export interface BodyHub {
  slug: string;
  name: string;
  plural: string;
  bodies: string[];
  description: string;
}

export const BODY_HUBS: BodyHub[] = [
  {
    slug: 'krossovery',
    name: 'Кроссовер',
    plural: 'Кроссоверы',
    bodies: ['Кроссовер'],
    description: 'Сравнение утильсбора 2026 и 2027 для популярных кроссоверов из Китая, Кореи, Японии и Европы — какие версии проходят под льготу 3 400 / 5 200 ₽.',
  },
  {
    slug: 'sedany',
    name: 'Седан',
    plural: 'Седаны и лифтбеки',
    bodies: ['Седан', 'Лифтбек'],
    description: 'Расчёт утильсбора и растаможки седанов и лифтбеков 2026–2027: Camry, Octavia, Elantra, K5, BMW 3 серии и китайские седаны.',
  },
  {
    slug: 'miniveny',
    name: 'Минивэн',
    plural: 'Минивэны',
    bodies: ['Минивэн'],
    description: 'Семейные минивэны из Японии, Кореи и Китая в 2026–2027: какие модели укладываются в льготные 5 200 ₽ (Stepwgn, Freed, Noah, Voxy), а где коммерческий сбор (Carnival, Alphard).',
  },
  {
    slug: 'vnedorozhniki',
    name: 'Внедорожник',
    plural: 'Внедорожники',
    bodies: ['Внедорожник'],
    description: 'Утильсбор и растаможка рамных и полноприводных внедорожников 2026–2027: Tank, Prado, Jimny, Mohave и аналоги.',
  },
  {
    slug: 'kompaktnye',
    name: 'Компактные авто',
    plural: 'Хэтчбеки, универсалы и кей-кары',
    bodies: ['Хэтчбек', 'Универсал', 'Кей-кар', 'Шутинг-брейк'],
    description: 'Компактные городские авто, хэтчбеки, универсалы и японские кей-кары 0.66–1.5 л с минимальной таможней и льготным утильсбором.',
  },
];

export function getCarCalc(car: CarEntry): CalcResult {
  return calculateImport(
    {
      buyer: 'personal',
      engineType: car.engineType,
      age: car.defaultAge,
      volumeCc: car.volumeCc,
      powerHp: car.powerHp,
      price: car.defaultPrice,
      currency: car.currency,
    },
    RATES_DATA.rates,
  );
}

export interface BrandGroup {
  brand: string;
  brandSlug: string;
  country: CarEntry['country'];
  cars: CarEntry[];
  preferentialCount: number;
}

export function getBrands(): BrandGroup[] {
  const map = new Map<string, BrandGroup>();
  for (const car of CARS) {
    const existing = map.get(car.brandSlug);
    const isPref = getCarCalc(car).util.isPreferential;
    if (existing) {
      existing.cars.push(car);
      if (isPref) existing.preferentialCount += 1;
    } else {
      map.set(car.brandSlug, {
        brand: car.brand,
        brandSlug: car.brandSlug,
        country: car.country,
        cars: [car],
        preferentialCount: isPref ? 1 : 0,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.brand.localeCompare(b.brand, 'en'));
}

export function getRelatedCars(car: CarEntry, limit = 6): CarEntry[] {
  const sameBrand = CARS.filter((c) => c.slug !== car.slug && c.brandSlug === car.brandSlug);
  const sameCountry = CARS.filter(
    (c) => c.slug !== car.slug && c.brandSlug !== car.brandSlug && c.country === car.country,
  );
  const prefAlternatives = CARS.filter(
    (c) =>
      c.slug !== car.slug &&
      c.brandSlug !== car.brandSlug &&
      c.body === car.body &&
      getCarCalc(c).util.isPreferential,
  );

  const unique: CarEntry[] = [];
  const seen = new Set<string>();
  for (const list of [sameBrand, prefAlternatives, sameCountry]) {
    for (const item of list) {
      if (!seen.has(item.slug)) {
        seen.add(item.slug);
        unique.push(item);
      }
      if (unique.length >= limit) return unique;
    }
  }
  return unique;
}
