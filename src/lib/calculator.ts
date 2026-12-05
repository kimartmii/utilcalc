/**
 * Движок расчёта утилизационного сбора, таможенной пошлины (ЕТС) и сборов в РФ на 2026 и 2027 годы.
 * Основание:
 * - Утильсбор: Постановление Правительства РФ № 1291 в редакции ПП № 1713 (шкала по объёму и мощности,
 *   льготный порог 160 л.с. для ДВС/PHEV и 80 л.с. / 58,84 кВт 30-мин мощности для EV/EREV; индексация +10% с 01.01.2027).
 * - Таможенная пошлина для физлиц: Решение Совета ЕЭК № 107 (ЕТС).
 * - Таможенный сбор: Постановление Правительства РФ № 1637 (в ред. № 1638).
 */

export type BuyerType = 'personal' | 'commercial';
export type EngineType = 'ice' | 'parallel_hybrid' | 'erev' | 'ev';
export type AgeBracket = 'under3' | '3to5' | 'over5';
export type CurrencyCode = 'RUB' | 'EUR' | 'USD' | 'CNY' | 'JPY' | 'KRW';

export interface RatesMap {
  RUB: number;
  EUR: number;
  USD: number;
  CNY: number;
  JPY: number;
  KRW: number;
}

export interface CalcInput {
  buyer: BuyerType;
  engineType: EngineType;
  age: AgeBracket;
  volumeCc: number;   // рабочий объём ДВС в см³ (0 для чистых EV)
  powerHp: number;    // для ICE / parallel_hybrid: мощность в л.с.; для EV / EREV: 30-минутная мощность в л.с.
  price: number;      // стоимость авто в выбранной валюте
  currency: CurrencyCode;
}

export interface UtilResult {
  fee2026: number;
  fee2027: number;
  coeff2026: number;
  coeff2027: number;
  isPreferential: boolean;
  reason: string;
}

export interface CalcResult {
  priceRub: number;
  priceEur: number;
  dutyRub: number;
  dutyNote: string;
  exciseRub: number;
  vatRub: number;
  customsClearanceRub: number;
  util: UtilResult;
  totalCustoms2026: number;
  totalCustoms2027: number;
  grandTotal2026: number;
  grandTotal2027: number;
  delta2027: number;
  powerKw: number;
}

export const UTIL_BASE_RATE = 20_000;
export const HP_TO_KW = 0.73549875;

interface CoeffRow {
  maxHp: number; // верхняя граница (включительно), Infinity для последней ступени
  new2026: number;
  used2026: number;
  new2027: number;
  used2027: number;
}

// Сетка коэффициентов ПП № 1291 / № 1713 на 2026 и 2027 (плановая индексация +10% с 01.01.2027)
export const ICE_UTIL_TABLE: Record<'under1' | '1to2' | '2to3' | '3to35' | 'over35', CoeffRow[]> = {
  under1: [
    { maxHp: 160, new2026: 14.88, used2026: 27.60, new2027: 16.37, used2027: 30.36 },
    { maxHp: 190, new2026: 22.50, used2026: 38.40, new2027: 24.75, used2027: 42.24 },
    { maxHp: Infinity, new2026: 31.20, used2026: 51.00, new2027: 34.32, used2027: 56.10 },
  ],
  '1to2': [
    { maxHp: 160, new2026: 40.04, used2026: 70.44, new2027: 44.04, used2027: 77.48 },
    { maxHp: 190, new2026: 45.00, used2026: 74.64, new2027: 49.50, used2027: 82.10 },
    { maxHp: 220, new2026: 47.64, used2026: 79.20, new2027: 52.40, used2027: 87.12 },
    { maxHp: 250, new2026: 50.52, used2026: 83.88, new2027: 55.57, used2027: 92.27 },
    { maxHp: 300, new2026: 104.11, used2026: 155.30, new2027: 114.52, used2027: 170.83 },
    { maxHp: 350, new2026: 137.11, used2026: 182.50, new2027: 150.82, used2027: 200.75 },
    { maxHp: Infinity, new2026: 152.00, used2026: 198.00, new2027: 167.20, used2027: 217.80 },
  ],
  '2to3': [
    { maxHp: 160, new2026: 115.24, used2026: 154.38, new2027: 126.76, used2027: 169.82 },
    { maxHp: 190, new2026: 115.34, used2026: 172.80, new2027: 126.87, used2027: 190.08 },
    { maxHp: 220, new2026: 118.20, used2026: 175.08, new2027: 130.02, used2027: 192.59 },
    { maxHp: 250, new2026: 120.12, used2026: 177.60, new2027: 132.13, used2027: 195.36 },
    { maxHp: 300, new2026: 145.20, used2026: 190.12, new2027: 159.72, used2027: 209.13 },
    { maxHp: 350, new2026: 160.00, used2026: 210.00, new2027: 176.00, used2027: 231.00 },
    { maxHp: Infinity, new2026: 179.25, used2026: 228.50, new2027: 197.18, used2027: 251.35 },
  ],
  '3to35': [
    { maxHp: 250, new2026: 145.11, used2026: 210.00, new2027: 159.62, used2027: 231.00 },
    { maxHp: 320, new2026: 170.50, used2026: 225.00, new2027: 187.55, used2027: 247.50 },
    { maxHp: Infinity, new2026: 195.50, used2026: 245.00, new2027: 215.05, used2027: 269.50 },
  ],
  over35: [
    { maxHp: 300, new2026: 165.47, used2026: 225.00, new2027: 182.02, used2027: 247.50 },
    { maxHp: 400, new2026: 195.00, used2026: 235.00, new2027: 214.50, used2027: 258.50 },
    { maxHp: Infinity, new2026: 221.30, used2026: 248.00, new2027: 243.43, used2027: 272.80 },
  ],
};

// Шкала для электромобилей (EV) и последовательных гибридов (EREV) по 30-минутной мощности в кВт
interface EvCoeffRow {
  maxKw: number;
  new2026: number;
  used2026: number;
  new2027: number;
  used2027: number;
}

export const EV_UTIL_TABLE: EvCoeffRow[] = [
  { maxKw: 58.84, new2026: 40.04, used2026: 47.40, new2027: 44.05, used2027: 52.14 },
  { maxKw: 73.55, new2026: 49.56, used2026: 58.68, new2027: 54.52, used2027: 64.55 },
  { maxKw: 110.33, new2026: 63.22, used2026: 74.86, new2027: 69.54, used2027: 82.35 },
  { maxKw: 147.10, new2026: 87.46, used2026: 103.58, new2027: 96.21, used2027: 113.94 },
  { maxKw: Infinity, new2026: 121.50, used2026: 143.90, new2027: 133.65, used2027: 158.29 },
];

export function calcUtilizationFee(
  buyer: BuyerType,
  engineType: EngineType,
  age: AgeBracket,
  volumeCc: number,
  powerHp: number,
): UtilResult {
  const isNew = age === 'under3';
  const powerKw = powerHp * HP_TO_KW;

  // Электромобили и последовательные гибриды (EREV) — порог льготы 80 л.с. (58.84 кВт) 30-мин мощности
  if (engineType === 'ev' || engineType === 'erev') {
    if (buyer === 'personal' && powerKw <= 58.84) {
      const coeff = isNew ? 0.17 : 0.26;
      const fee = Math.round(UTIL_BASE_RATE * coeff);
      return {
        fee2026: fee,
        fee2027: fee,
        coeff2026: coeff,
        coeff2027: coeff,
        isPreferential: true,
        reason: 'Льготный утильсбор для физлиц: 30-минутная мощность до 80 л.с. (58,84 кВт), личное пользование от 12 мес.',
      };
    }

    const row = EV_UTIL_TABLE.find((r) => powerKw <= r.maxKw) ?? EV_UTIL_TABLE[EV_UTIL_TABLE.length - 1];
    const coeff2026 = isNew ? row.new2026 : row.used2026;
    const coeff2027 = isNew ? row.new2027 : row.used2027;
    return {
      fee2026: Math.round(UTIL_BASE_RATE * coeff2026),
      fee2027: Math.round(UTIL_BASE_RATE * coeff2027),
      coeff2026,
      coeff2027,
      isPreferential: false,
      reason:
        buyer === 'commercial'
          ? 'Коммерческий утильсбор (юрлицо / перепродажа) по шкале 30-минутной мощности.'
          : '30-минутная мощность превышает льготный порог 80 л.с. (58,84 кВт) — применяется коммерческая шкала ПП № 1713.',
    };
  }

  // ДВС и параллельные гибриды — порог льготы 160 л.с. и объём до 3000 см³
  if (buyer === 'personal' && volumeCc <= 3000 && powerHp <= 160) {
    const coeff = isNew ? 0.17 : 0.26;
    const fee = Math.round(UTIL_BASE_RATE * coeff);
    return {
      fee2026: fee,
      fee2027: fee,
      coeff2026: coeff,
      coeff2027: coeff,
      isPreferential: true,
      reason: 'Льготный утильсбор для физлиц: объём до 3,0 л и мощность до 160 л.с. (не продавать 12 мес.).',
    };
  }

  let volKey: keyof typeof ICE_UTIL_TABLE;
  if (volumeCc <= 1000) volKey = 'under1';
  else if (volumeCc <= 2000) volKey = '1to2';
  else if (volumeCc <= 3000) volKey = '2to3';
  else if (volumeCc <= 3500) volKey = '3to35';
  else volKey = 'over35';

  const rows = ICE_UTIL_TABLE[volKey];
  const row = rows.find((r) => powerHp <= r.maxHp) ?? rows[rows.length - 1];
  const coeff2026 = isNew ? row.new2026 : row.used2026;
  const coeff2027 = isNew ? row.new2027 : row.used2027;

  let reason = 'Коммерческая шкала утильсбора ПП № 1713.';
  if (buyer === 'commercial') {
    reason = 'Коммерческий утильсбор (юрлицо или перепродажа ранее 12 месяцев).';
  } else if (volumeCc > 3000) {
    reason = 'Объём двигателя свыше 3,0 л — льгота для физлиц не действует.';
  } else if (powerHp > 160) {
    reason = `Мощность ${powerHp} л.с. превышает льготный порог 160 л.с. — применяется коммерческая шкала ПП № 1713.`;
  }

  return {
    fee2026: Math.round(UTIL_BASE_RATE * coeff2026),
    fee2027: Math.round(UTIL_BASE_RATE * coeff2027),
    coeff2026,
    coeff2027,
    isPreferential: false,
    reason,
  };
}

// Акциз за 1 л.с. (НК РФ ст. 193, ориентир ставок 2026 г. — применяется для EV и коммерческого ввоза)
export function calcExciseRub(powerHp: number): number {
  let ratePerHp = 0;
  if (powerHp <= 90) ratePerHp = 0;
  else if (powerHp <= 150) ratePerHp = 61;
  else if (powerHp <= 200) ratePerHp = 583;
  else if (powerHp <= 300) ratePerHp = 955;
  else if (powerHp <= 400) ratePerHp = 1628;
  else if (powerHp <= 500) ratePerHp = 1685;
  else ratePerHp = 1740;
  return Math.round(powerHp * ratePerHp);
}

// Таможенный сбор за оформление (ПП № 1637 / № 1638)
export function calcCustomsClearanceFee(buyer: BuyerType, priceRub: number): number {
  if (buyer === 'personal') {
    return 689; // фиксированный сбор по пассажирской таможенной декларации (ПТД)
  }
  if (priceRub <= 200_000) return 1_231;
  if (priceRub <= 450_000) return 2_462;
  if (priceRub <= 1_200_000) return 4_924;
  if (priceRub <= 2_700_000) return 13_541;
  if (priceRub <= 4_200_000) return 18_465;
  if (priceRub <= 5_500_000) return 21_344;
  if (priceRub <= 10_000_000) return 49_240;
  return 73_860;
}

// Единая таможенная пошлина (ЕТС, Решение Совета ЕЭК № 107) для физлиц
export function calcPersonalEtcDutyEur(age: AgeBracket, volumeCc: number, priceEur: number): { eur: number; note: string } {
  if (age === 'under3') {
    let pct = 0.48;
    let minPerCc = 5.5;
    if (priceEur <= 8_500) { pct = 0.54; minPerCc = 2.5; }
    else if (priceEur <= 16_700) { pct = 0.48; minPerCc = 3.5; }
    else if (priceEur <= 42_300) { pct = 0.48; minPerCc = 5.5; }
    else if (priceEur <= 84_500) { pct = 0.48; minPerCc = 7.5; }
    else if (priceEur <= 169_000) { pct = 0.48; minPerCc = 15.0; }
    else { pct = 0.48; minPerCc = 20.0; }

    const byPct = priceEur * pct;
    const byVol = volumeCc * minPerCc;
    const eur = Math.max(byPct, byVol);
    const note =
      byPct >= byVol
        ? `ЕТС до 3 лет: ${Math.round(pct * 100)}% от таможенной стоимости`
        : `ЕТС до 3 лет: минимум ${minPerCc} € за 1 см³`;
    return { eur, note };
  }

  if (age === '3to5') {
    let perCc = 3.6;
    if (volumeCc <= 1000) perCc = 1.5;
    else if (volumeCc <= 1500) perCc = 1.7;
    else if (volumeCc <= 1800) perCc = 2.5;
    else if (volumeCc <= 2300) perCc = 2.7;
    else if (volumeCc <= 3000) perCc = 3.0;
    return { eur: volumeCc * perCc, note: `ЕТС 3–5 лет: ${perCc} € × ${volumeCc} см³` };
  }

  // Старше 5 лет
  let perCc = 5.7;
  if (volumeCc <= 1000) perCc = 3.0;
  else if (volumeCc <= 1500) perCc = 3.2;
  else if (volumeCc <= 1800) perCc = 3.5;
  else if (volumeCc <= 2300) perCc = 4.8;
  else if (volumeCc <= 3000) perCc = 5.0;
  return { eur: volumeCc * perCc, note: `ЕТС старше 5 лет: ${perCc} € × ${volumeCc} см³` };
}

export function calculateImport(input: CalcInput, rates: RatesMap): CalcResult {
  const safePrice = Math.max(0, Number(input.price) || 0);
  const safeVol = input.engineType === 'ev' ? 0 : Math.max(0, Number(input.volumeCc) || 0);
  const safeHp = Math.max(1, Number(input.powerHp) || 1);

  const curRate = rates[input.currency] ?? 1;
  const eurRate = rates.EUR || 100;
  const priceRub = Math.round(safePrice * curRate);
  const priceEur = eurRate > 0 ? priceRub / eurRate : 0;

  let dutyRub = 0;
  let dutyNote = '';
  let exciseRub = 0;
  let vatRub = 0;

  if (input.engineType === 'ev' || input.buyer === 'commercial') {
    // Для электромобилей и юрлиц — совокупный таможенный платёж: пошлина 15% + акциз + НДС 22% (с 2026 г.)
    dutyRub = Math.round(priceRub * 0.15);
    exciseRub = calcExciseRub(safeHp);
    vatRub = Math.round((priceRub + dutyRub + exciseRub) * 0.22);
    dutyNote =
      input.engineType === 'ev'
        ? 'Электромобиль: ввозная пошлина 15% + акциз + НДС 22%'
        : 'Юрлицо / коммерческий ввоз: пошлина 15% + акциз + НДС 22%';
  } else {
    const etc = calcPersonalEtcDutyEur(input.age, safeVol, priceEur);
    dutyRub = Math.round(etc.eur * eurRate);
    dutyNote = etc.note;
  }

  const customsClearanceRub = calcCustomsClearanceFee(input.buyer, priceRub);
  const util = calcUtilizationFee(input.buyer, input.engineType, input.age, safeVol, safeHp);

  const baseCustoms = dutyRub + exciseRub + vatRub + customsClearanceRub;
  const totalCustoms2026 = baseCustoms + util.fee2026;
  const totalCustoms2027 = baseCustoms + util.fee2027;

  return {
    priceRub,
    priceEur: Math.round(priceEur),
    dutyRub,
    dutyNote,
    exciseRub,
    vatRub,
    customsClearanceRub,
    util,
    totalCustoms2026,
    totalCustoms2027,
    grandTotal2026: priceRub + totalCustoms2026,
    grandTotal2027: priceRub + totalCustoms2027,
    delta2027: totalCustoms2027 - totalCustoms2026,
    powerKw: Math.round(safeHp * HP_TO_KW * 10) / 10,
  };
}

export function formatRub(val: number): string {
  return new Intl.NumberFormat('ru-RU').format(Math.round(val)) + ' ₽';
}

export function formatNum(val: number): string {
  return new Intl.NumberFormat('ru-RU').format(Math.round(val));
}
