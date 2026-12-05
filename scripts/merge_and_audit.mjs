#!/usr/bin/env node
/**
 * Слияние и строгий аудит базы автомобилей (cars.json + batch_*.json).
 * Проверяет схему, дубли slug, физическую корректность объёма/мощности/цен,
 * корректность расчёта 2026 и 2027 по ПП № 1713 и сохраняет чистый cars.json.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateImport } from '../src/lib/calculator.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../src/data');
const MAIN_PATH = path.join(DATA_DIR, 'cars.json');
const RATES_PATH = path.join(DATA_DIR, 'rates.json');

const VALID_COUNTRIES = new Set(['Китай', 'Корея', 'Япония', 'Европа']);
const VALID_CURRENCIES = new Set(['CNY', 'KRW', 'JPY', 'EUR', 'USD', 'RUB']);
const VALID_ENGINES = new Set(['ice', 'parallel_hybrid', 'erev', 'ev']);
const VALID_AGES = new Set(['under3', '3to5', 'over5']);
const VALID_BODIES = new Set([
  'Кроссовер',
  'Седан',
  'Внедорожник',
  'Минивэн',
  'Лифтбек',
  'Хэтчбек',
  'Универсал',
  'Кей-кар',
  'Шутинг-брейк',
]);

const rates = JSON.parse(fs.readFileSync(RATES_PATH, 'utf8')).rates;
const baseCars = JSON.parse(fs.readFileSync(MAIN_PATH, 'utf8'));

const batchFiles = fs
  .readdirSync(DATA_DIR)
  .filter((f) => /^batch_.*\.json$/.test(f))
  .sort();

const combined = [...baseCars];
for (const file of batchFiles) {
  const full = path.join(DATA_DIR, file);
  const items = JSON.parse(fs.readFileSync(full, 'utf8'));
  assert.ok(Array.isArray(items), `${file} должен быть JSON-массивом`);
  console.log(`[LOAD] ${file}: ${items.length} моделей`);
  combined.push(...items);
}

const bySlug = new Map();
const warnings = [];

for (const car of combined) {
  assert.ok(typeof car.slug === 'string' && /^[a-z0-9-]+$/.test(car.slug), `Неверный slug: ${car.slug}`);
  if (bySlug.has(car.slug)) {
    warnings.push(`Пропущен дубль slug: ${car.slug}`);
    continue;
  }

  assert.ok(typeof car.brand === 'string' && car.brand.length >= 2, `Пустой brand у ${car.slug}`);
  assert.ok(typeof car.brandSlug === 'string' && /^[a-z0-9-]+$/.test(car.brandSlug), `Неверный brandSlug у ${car.slug}`);
  assert.ok(typeof car.model === 'string' && car.model.length >= 1, `Пустой model у ${car.slug}`);
  assert.ok(typeof car.trim === 'string' && car.trim.length >= 2, `Пустой trim у ${car.slug}`);
  assert.ok(VALID_COUNTRIES.has(car.country), `Неверная страна у ${car.slug}: ${car.country}`);
  assert.ok(VALID_CURRENCIES.has(car.currency), `Неверная валюта у ${car.slug}: ${car.currency}`);
  assert.ok(VALID_ENGINES.has(car.engineType), `Неверный engineType у ${car.slug}: ${car.engineType}`);
  assert.ok(VALID_AGES.has(car.defaultAge), `Неверный defaultAge у ${car.slug}: ${car.defaultAge}`);
  assert.ok(VALID_BODIES.has(car.body), `Неверный body у ${car.slug}: ${car.body}`);
  assert.ok(typeof car.note === 'string' && car.note.length >= 25, `Слишком короткое note у ${car.slug}`);

  // Физическая валидация мотора
  if (car.engineType === 'ev') {
    assert.equal(car.volumeCc, 0, `У электромобиля ${car.slug} volumeCc должен быть 0`);
    assert.ok(car.powerHp >= 40 && car.powerHp <= 350, `Подозрительная 30-мин мощность EV у ${car.slug}: ${car.powerHp}`);
  } else {
    assert.ok(car.volumeCc >= 600 && car.volumeCc <= 6500, `Подозрительный объём ДВС у ${car.slug}: ${car.volumeCc}`);
    assert.ok(car.powerHp >= 45 && car.powerHp <= 650, `Подозрительная мощность у ${car.slug}: ${car.powerHp}`);
  }

  // Проверка расчёта
  const res = calculateImport(
    {
      buyer: 'personal',
      engineType: car.engineType,
      age: car.defaultAge,
      volumeCc: car.volumeCc,
      powerHp: car.powerHp,
      price: car.defaultPrice,
      currency: car.currency,
    },
    rates,
  );
  assert.ok(res.priceRub >= 300_000 && res.priceRub <= 30_000_000, `Подозрительная цена в рублях у ${car.slug}: ${res.priceRub}`);
  assert.ok(res.grandTotal2027 >= res.grandTotal2026, `2027 < 2026 у ${car.slug}`);

  bySlug.set(car.slug, {
    slug: car.slug,
    brand: car.brand.trim(),
    brandSlug: car.brandSlug.trim(),
    model: car.model.trim(),
    trim: car.trim.trim(),
    country: car.country,
    body: car.body,
    engineType: car.engineType,
    volumeCc: Math.round(car.volumeCc),
    powerHp: Math.round(car.powerHp),
    defaultAge: car.defaultAge,
    defaultPrice: Math.round(car.defaultPrice),
    currency: car.currency,
    popular: Boolean(car.popular),
    note: car.note.trim(),
  });
}

// Сортируем: популярные первыми, затем по стране и бренду/модели
const COUNTRY_ORDER = { Китай: 1, Корея: 2, Япония: 3, Европа: 4 };
const finalCars = Array.from(bySlug.values()).sort((a, b) => {
  if (a.popular !== b.popular) return a.popular ? -1 : 1;
  if (COUNTRY_ORDER[a.country] !== COUNTRY_ORDER[b.country]) {
    return COUNTRY_ORDER[a.country] - COUNTRY_ORDER[b.country];
  }
  return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`, 'en');
});

if (process.argv.includes('--apply')) {
  fs.writeFileSync(MAIN_PATH, JSON.stringify(finalCars, null, 2) + '\n', 'utf8');
  for (const file of batchFiles) {
    fs.unlinkSync(path.join(DATA_DIR, file));
  }
  console.log(`[SAVED] cars.json обновлён (${finalCars.length} моделей), временные batch_*.json очищены.`);
} else {
  console.log(`[DRY-RUN] Готово к слиянию: ${finalCars.length} уникальных моделей (запусти с --apply для записи).`);
}

const byCountry = {};
let prefTotal = 0;
for (const c of finalCars) {
  byCountry[c.country] = (byCountry[c.country] || 0) + 1;
  const r = calculateImport(
    {
      buyer: 'personal',
      engineType: c.engineType,
      age: c.defaultAge,
      volumeCc: c.volumeCc,
      powerHp: c.powerHp,
      price: c.defaultPrice,
      currency: c.currency,
    },
    rates,
  );
  if (r.util.isPreferential) prefTotal++;
}
console.log('[STATS] По странам:', byCountry, `| Под льготу: ${prefTotal}/${finalCars.length}`);
if (warnings.length) {
  console.log('[WARN]', warnings.join('; '));
}
