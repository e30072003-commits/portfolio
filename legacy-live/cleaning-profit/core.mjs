// All input amounts are decimal strings. Empty fields remain unknown, never zero.
const MAX_INPUT = 1_000_000_000;
const MAX_ROWS = 100;
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const isObject = value => value !== null && typeof value === 'object'
  && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));

export function num(value) {
  if (typeof value !== 'string') return null;
  const source = value.trim();
  if (!source || source.length > 32 || !/^(?:(?:\d+|\d{1,3}(?:[ \u00a0\u2009\u202f]\d{3})+)(?:[.,]\d*)?|[.,]\d+)$/.test(source)) return null;
  const parsed = Number(source.replace(/[ \u00a0\u2009\u202f]/g, '').replace(',', '.'));
  return Number.isFinite(parsed) && parsed <= MAX_INPUT ? parsed : null;
}

export function freshJob(id, title = '') {
  return {
    id, title, price: '', distance: '', distanceMode: 'return', transport: 'car', congestionKm: '0',
    tripCost: '', chemMode: 'total', chemTotal: '', chemicals: [], expenses: [], reviewed: false,
  };
}

export function freshState() {
  return {
    version: 2,
    settings: { target: '3000', fuelPrice: '', consumption: '', congestionConsumption: '', wearRate: '', allInRate: '', percent: '0' },
    jobs: [freshJob('a', 'Выезд 1'), freshJob('b', 'Выезд 2')],
    active: 0,
    view: 'edit',
  };
}

function round2(value) {
  if (value === null) return null;
  const rounded = Math.round((value + Math.sign(value) * Number.EPSILON * Math.abs(value)) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function ceilPrice(value) {
  // Remove only floating-point noise at an integer boundary, not real kopecks.
  return Math.ceil(value - Number.EPSILON * Math.max(1, Math.abs(value)) * 4);
}

export function calculate(job, settings) {
  job = isObject(job) ? job : {};
  settings = isObject(settings) ? settings : {};
  const missing = [];
  const read = (value, label, { positive = false, max = MAX_INPUT } = {}) => {
    const parsed = num(value);
    if (parsed === null || parsed > max || (positive && parsed <= 0)) {
      missing.push(label);
      return null;
    }
    return parsed;
  };
  const price = read(job.price, 'Укажите цену заказа: 0 или больше');
  const target = read(settings.target, 'Укажите желаемый остаток: 0 или больше');
  const percent = read(settings.percent, 'Укажите процент удержаний от 0 до 99', { max: 99 });

  let distance = null;
  if (job.transport === 'fixed') {
    // Distance is hidden in this mode and does not affect its fixed trip cost.
    const optionalDistance = num(job.distance);
    if (optionalDistance !== null && ['return', 'oneway'].includes(job.distanceMode)) {
      distance = optionalDistance * (job.distanceMode === 'oneway' ? 2 : 1);
    }
  } else {
    distance = read(job.distance, 'Укажите расстояние: 0 или больше');
    if (!['return', 'oneway'].includes(job.distanceMode)) {
      missing.push('Выберите расстояние в одну сторону или за весь путь');
      distance = null;
    } else if (distance !== null && job.distanceMode === 'oneway') distance *= 2;
  }

  let fuel = 0;
  let wear = 0;
  let travel = null;
  if (job.transport === 'car') {
    const jam = read(job.congestionKm ?? '0', 'Укажите километры в пробках: 0 или больше');
    if (jam !== null && distance !== null && jam > distance) missing.push('Километров в пробках не может быть больше всего пути');
    if (distance === 0 && jam === 0) travel = 0;
    else if (distance !== null) {
      const fuelPrice = read(settings.fuelPrice, 'Укажите цену топлива: 0 или больше');
      const consumption = jam === distance ? 0 : read(settings.consumption, 'Укажите обычный расход топлива: 0 или больше');
      const jamConsumption = jam > 0 ? read(settings.congestionConsumption, 'Укажите расход в пробках: 0 или больше') : 0;
      const wearRate = read(settings.wearRate, 'Укажите резерв на износ за км: 0 или больше');
      fuel = fuelPrice === null || consumption === null || jamConsumption === null || jam === null || jam > distance ? null : ((distance - jam) * consumption + jam * jamConsumption) / 100 * fuelPrice;
      wear = wearRate === null ? null : distance * wearRate;
      travel = fuel === null || wear === null ? null : fuel + wear;
    } else {
      fuel = null;
      wear = null;
    }
  } else if (job.transport === 'perKm') {
    if (distance === 0) travel = 0;
    else {
      const rate = read(settings.allInRate, 'Укажите полную стоимость дороги за км: 0 или больше');
      travel = distance === null || rate === null ? null : distance * rate;
    }
  } else if (job.transport === 'fixed') {
    travel = read(job.tripCost, 'Укажите сумму за поездку: 0 или больше');
  } else missing.push('Выберите способ расчёта дороги');

  let chemistry = null;
  if (job.chemMode === 'total') {
    chemistry = read(job.chemTotal, 'Укажите расходы на химию: 0 или больше');
  } else if (job.chemMode === 'detail') {
    if (!Array.isArray(job.chemicals) || job.chemicals.length === 0 || job.chemicals.length > MAX_ROWS) {
      missing.push('Добавьте средство или укажите общую сумму расходов на химию');
    } else {
      let complete = true;
      let sum = 0;
      job.chemicals.forEach((row, index) => {
        const label = `Средство ${index + 1}`;
        if (!isObject(row)) { missing.push(`${label}: проверьте данные`); complete = false; return; }
        if (!['ml', 'g'].includes(row.unit)) {
          missing.push(`${label}: выберите миллилитры или граммы`);
          complete = false;
        }
        const packPrice = read(row.packPrice, `${label}: укажите цену упаковки`);
        const packSize = read(row.packSize, `${label}: объём или масса упаковки должны быть больше 0`, { positive: true });
        let used = null;
        if (row.usageMode === 'direct') used = read(row.used, `${label}: укажите расход средства`);
        else if (row.usageMode === 'dilution') {
          const water = read(row.waterLiters, `${label}: укажите литры воды`);
          const dose = read(row.dose, `${label}: укажите дозировку на литр воды`);
          used = water === null || dose === null ? null : water * dose;
        } else missing.push(`${label}: выберите способ ввода расхода`);
        if (packPrice === null || packSize === null || used === null) complete = false;
        else sum += packPrice / packSize * used;
      });
      if (complete) chemistry = sum;
    }
  } else missing.push('Выберите способ расчёта химии');

  let extras = 0;
  if (!Array.isArray(job.expenses) || job.expenses.length > MAX_ROWS) {
    missing.push('Проверьте список прочих расходов');
    extras = null;
  } else {
    for (const [index, row] of job.expenses.entries()) {
      const amount = read(isObject(row) ? row.amount : undefined, `Прочий расход ${index + 1}: укажите сумму`);
      if (amount === null) extras = null;
      else if (extras !== null) extras += amount;
    }
  }

  const fees = price === null || percent === null ? null : price * percent / 100;
  const base = travel === null || chemistry === null || extras === null ? null : travel + chemistry + extras;
  let total = base === null || fees === null ? null : base + fees;
  let remaining = price === null || total === null ? null : price - total;
  let recommendedPrice = base === null || target === null || percent === null
    ? null : ceilPrice((base + target) / (1 - percent / 100));
  if ([base, total, remaining, recommendedPrice].some(value => value !== null && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER / 100))) {
    missing.push('Получилась слишком большая сумма: проверьте значения и единицы');
    total = remaining = recommendedPrice = null;
  }
  const valid = missing.length === 0;
  // Classify the same kopeck amount that is displayed, so -0.00 cannot appear as a loss.
  const resultRemaining = round2(remaining);
  const resultTarget = round2(target);
  const status = !valid || job.reviewed !== true ? 'incomplete'
    : resultRemaining < 0 ? 'loss'
      : resultRemaining < resultTarget ? 'below' : 'target';
  return {
    valid, missing, price: round2(price), distance: round2(distance), fuel: round2(fuel), wear: round2(wear),
    travel: round2(travel), chemistry: round2(chemistry), extras: round2(extras), fees: round2(fees),
    total: round2(total), remaining: resultRemaining, target: resultTarget, recommendedPrice, status,
  };
}

export function compare(a, b, settings) {
  const resultA = calculate(a, settings);
  const resultB = calculate(b, settings);
  const ready = resultA.valid && resultB.valid && a?.reviewed === true && b?.reviewed === true;
  return { a: resultA, b: resultB, ready, difference: ready ? round2(resultA.remaining - resultB.remaining) : null };
}

function fail(path) { throw new Error(`Некорректная резервная копия: ${path}`); }
function object(value, keys, path) {
  if (!isObject(value) || Object.keys(value).length !== keys.length || keys.some(key => !own(value, key))) fail(path);
  return value;
}
function plain(value, max, path) {
  if (typeof value !== 'string' || value.length > max || /[<>\u0000-\u001f\u007f]/.test(value)) fail(path);
  return value.trim();
}
function identifier(value, path) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) fail(path);
  return value;
}
function decimal(value, path, { positive = false, max = MAX_INPUT } = {}) {
  if (typeof value !== 'string' || value.length > 32) fail(path);
  const trimmed = value.trim();
  if (!trimmed) return '';
  const parsed = num(trimmed);
  if (parsed === null || parsed > max || (positive && parsed <= 0)) fail(path);
  return trimmed;
}
function choice(value, choices, path) {
  if (!choices.includes(value)) fail(path);
  return value;
}
function rows(value, path, sanitize) {
  if (!Array.isArray(value) || value.length > MAX_ROWS) fail(path);
  const result = value.map((entry, index) => sanitize(entry, `${path} ${index + 1}`));
  if (new Set(result.map(entry => entry.id)).size !== result.length) fail(`${path}: одинаковые идентификаторы`);
  return result;
}

export function validateState(input) {
  object(input, ['version', 'settings', 'jobs', 'active', 'view'], 'структура');
  // Migrate existing calculations without changing their distances, costs or result.
  if (input.version === 1) {
    object(input.settings, ['target', 'fuelPrice', 'consumption', 'wearRate', 'allInRate', 'percent'], 'старые настройки');
    if (!Array.isArray(input.jobs)) fail('старые заказы');
    const jobs = input.jobs.map(job => {object(job, ['id', 'title', 'price', 'distance', 'distanceMode', 'transport', 'tripCost', 'chemMode', 'chemTotal', 'chemicals', 'expenses', 'reviewed'], 'старый заказ');return {...job,congestionKm:'0'};});
    input={...input,version:2,settings:{...input.settings,congestionConsumption:''},jobs};
  }
  if (input.version !== 2) fail('версия');
  const settingsKeys = ['target', 'fuelPrice', 'consumption', 'congestionConsumption', 'wearRate', 'allInRate', 'percent'];
  object(input.settings, settingsKeys, 'настройки');
  const settings = Object.fromEntries(settingsKeys.map(key => [key,
    decimal(input.settings[key], `настройки / ${key}`, key === 'percent' ? { max: 99 } : {}),
  ]));
  const jobs = rows(input.jobs, 'заказы', (job, path) => {
    object(job, ['id', 'title', 'price', 'distance', 'distanceMode', 'transport', 'congestionKm', 'tripCost', 'chemMode', 'chemTotal', 'chemicals', 'expenses', 'reviewed'], path);
    if (typeof job.reviewed !== 'boolean') fail(`${path} / подтверждение`);
    return {
      id: identifier(job.id, `${path} / id`), title: plain(job.title, 120, `${path} / название`),
      price: decimal(job.price, `${path} / цена`), distance: decimal(job.distance, `${path} / расстояние`),
      congestionKm: decimal(job.congestionKm, `${path} / километры в пробках`),
      distanceMode: choice(job.distanceMode, ['return', 'oneway'], `${path} / тип расстояния`),
      transport: choice(job.transport, ['car', 'perKm', 'fixed'], `${path} / дорога`),
      tripCost: decimal(job.tripCost, `${path} / сумма поездки`),
      chemMode: choice(job.chemMode, ['total', 'detail'], `${path} / химия`),
      chemTotal: decimal(job.chemTotal, `${path} / сумма химии`),
      chemicals: rows(job.chemicals, `${path} / средства`, (row, rowPath) => {
        object(row, ['id', 'name', 'unit', 'packPrice', 'packSize', 'usageMode', 'used', 'waterLiters', 'dose'], rowPath);
        return {
          id: identifier(row.id, `${rowPath} / id`), name: plain(row.name, 120, `${rowPath} / название`),
          unit: choice(row.unit, ['ml', 'g'], `${rowPath} / единицы`),
          packPrice: decimal(row.packPrice, `${rowPath} / цена упаковки`),
          packSize: decimal(row.packSize, `${rowPath} / размер упаковки`, { positive: true }),
          usageMode: choice(row.usageMode, ['direct', 'dilution'], `${rowPath} / расход`),
          used: decimal(row.used, `${rowPath} / расход средства`),
          waterLiters: decimal(row.waterLiters, `${rowPath} / литры воды`),
          dose: decimal(row.dose, `${rowPath} / дозировка`),
        };
      }),
      expenses: rows(job.expenses, `${path} / прочие расходы`, (row, rowPath) => {
        object(row, ['id', 'name', 'amount'], rowPath);
        return {
          id: identifier(row.id, `${rowPath} / id`), name: plain(row.name, 120, `${rowPath} / название`),
          amount: decimal(row.amount, `${rowPath} / сумма`),
        };
      }),
      reviewed: job.reviewed,
    };
  });
  if (jobs.length !== 2) fail('должно быть два заказа');
  return {
    version: 2, settings, jobs,
    active: choice(input.active, [0, 1], 'активный заказ'),
    view: choice(input.view, ['edit', 'compare', 'settings'], 'экран'),
  };
}
