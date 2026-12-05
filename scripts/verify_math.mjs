import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Импортируем скомпилированный или проверяем напрямую через ts-совместимую проверку (Node 24 умеет запускать .ts!)
import { calculateImport } from '../src/lib/calculator.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ratesPayload = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../src/data/rates.json'), 'utf8'),
);
const cars = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../src/data/cars.json'), 'utf8'),
);

const rates = ratesPayload.rates;

// 1. Geely Monjaro 2.0T (1969 см³, 238 л.с., до 3 лет, физлицо) — коммерческая шкала 1-2л 220-250 л.с.
const monjaro = calculateImport(
  { buyer: 'personal', engineType: 'ice', age: 'under3', volumeCc: 1969, powerHp: 238, price: 185000, currency: 'CNY' },
  rates,
);
assert.equal(monjaro.util.isPreferential, false);
assert.equal(monjaro.util.fee2026, 1_010_400, 'Geely Monjaro 2026 утильсбор должен быть 1 010 400 ₽');
assert.equal(monjaro.util.fee2027, 1_111_400, 'Geely Monjaro 2027 утильсбор должен быть 1 111 400 ₽');
assert.equal(monjaro.delta2027, 101_000);

// 2. Geely Coolray 1.5T (1477 см³, 147 л.с., до 3 лет, физлицо) — льгота 3 400 ₽
const coolray = calculateImport(
  { buyer: 'personal', engineType: 'ice', age: 'under3', volumeCc: 1477, powerHp: 147, price: 92000, currency: 'CNY' },
  rates,
);
assert.equal(coolray.util.isPreferential, true);
assert.equal(coolray.util.fee2026, 3_400);
assert.equal(coolray.util.fee2027, 3_400);
assert.equal(coolray.delta2027, 0);

// 3. Honda Stepwgn 1.5T (1496 см³, 150 л.с., 3-5 лет, физлицо) — льгота 5 200 ₽ + ЕТС 1.7 €/см³
const stepwgn = calculateImport(
  { buyer: 'personal', engineType: 'ice', age: '3to5', volumeCc: 1496, powerHp: 150, price: 2450000, currency: 'JPY' },
  rates,
);
assert.equal(stepwgn.util.isPreferential, true);
assert.equal(stepwgn.util.fee2026, 5_200);
assert.equal(stepwgn.dutyRub, Math.round(1496 * 1.7 * rates.EUR));
assert.equal(stepwgn.customsClearanceRub, 689);

// 4. Toyota Land Cruiser Prado 2.7 (2693 см³, 163 л.с., 3-5 лет) — > 160 л.с., категория 2-3л 160-190 л.с.
const prado = calculateImport(
  { buyer: 'personal', engineType: 'ice', age: '3to5', volumeCc: 2693, powerHp: 163, price: 4400000, currency: 'JPY' },
  rates,
);
assert.equal(prado.util.isPreferential, false);
assert.equal(prado.util.fee2026, 3_456_000);
assert.equal(prado.util.fee2027, 3_801_600);

// 5. LiXiang L7 EREV (30-мин мощность 197 л.с. ≈ 144.9 кВт) — шкала EV/EREV 110.34-147.10 кВт
const l7 = calculateImport(
  { buyer: 'personal', engineType: 'erev', age: 'under3', volumeCc: 1496, powerHp: 197, price: 301800, currency: 'CNY' },
  rates,
);
assert.equal(l7.util.isPreferential, false);
assert.equal(l7.util.fee2026, 1_749_200);
assert.equal(l7.util.fee2027, 1_924_200);

// 6. Проверяем уникальность slug и валидность всех моделей в cars.json
const slugs = new Set();
for (const c of cars) {
  assert.ok(c.slug && !slugs.has(c.slug), `Дубль или пустой slug: ${c.slug}`);
  slugs.add(c.slug);
  const res = calculateImport(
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
  assert.ok(Number.isFinite(res.grandTotal2026) && res.grandTotal2026 > 0, `Некорректный расчёт для ${c.slug}`);
  assert.ok(res.grandTotal2027 >= res.grandTotal2026, `2027 не может быть меньше 2026 для ${c.slug}`);
}

console.log(`[OK] Все 5 эталонных кейсов и ${cars.length} моделей из каталога проверены без ошибок.`);
