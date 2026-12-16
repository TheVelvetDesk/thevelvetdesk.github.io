// Small free calculators shared by the guide pages and the embeddable widgets.
// The formulas match the full tools: Coat & Co. (paint), Floorline (boxes),
// Platewise (menu price), Ratecheck (effective rate) and Sweepquote (cleaning price).
// Nothing typed here leaves the page.

const usd = n => n.toLocaleString('en-US', {style: 'currency', currency: 'USD'});
const fixed = (n, d = 2) => n.toLocaleString('en-US', {maximumFractionDigits: d});

export const formulas = {
  paint({length, width, height, openings = 0, coats = 2, coverage = 350, waste = 10}) {
    const area = 2 * (length + width) * height - openings;
    if (!(area > 0)) throw Error('Check the room size and openings.');
    const gallons = Math.ceil(area * coats * (100 + waste) / (100 * coverage) - 1e-10);
    return {area, gallons};
  },
  floor({area, waste = 10, box, price = 0}) {
    if (!(area > 0 && box > 0)) throw Error('Enter the floor area and the coverage per box.');
    const gross = area * (1 + waste / 100), boxes = Math.ceil(gross / box - 1e-9);
    return {gross, boxes, cost: boxes * price};
  },
  food({batch, portions, target = 30, menu = 0}) {
    if (!(batch > 0 && portions >= 1 && target > 0 && target <= 100)) throw Error('Enter the batch cost, portions and a target between 1 and 100%.');
    const each = batch / portions, price = Math.ceil(each * 100 * 100 / target - 1e-8) / 100;
    return {each, price, current: menu > 0 ? each / menu * 100 : null};
  },
  fees({sales, fees, transactions = 0, rate = 0, per = 0, monthly = 0}) {
    if (!(sales > 0 && fees >= 0)) throw Error('Enter card sales and total fees from one statement.');
    const effective = fees / sales * 100;
    const quoted = rate || per || monthly ? Math.round((sales * rate / 100 + transactions * per + monthly) * 100) / 100 : null;
    return {effective, quoted, difference: quoted === null ? null : Math.round((fees - quoted) * 100) / 100};
  },
  cleaning({hours, wage, supplies = 0, margin = 35, step = 5}) {
    if (!(hours > 0 && wage > 0 && margin >= 0 && margin < 100)) throw Error('Enter worker-hours, hourly pay and a margin below 100%.');
    const cost = hours * wage + supplies, price = Math.ceil(cost / (1 - margin / 100) / step - 1e-9) * step;
    return {cost, price, kept: (price - cost) / price * 100};
  },
  order({count, spare = 5, price = 0}) {
    if (!(count >= 0)) throw Error('Enter the counted quantity.');
    const qty = Math.ceil(count * (1 + spare / 100) - 1e-9);
    return {qty, cost: qty * price};
  }
};

// Each calculator: fields [id, label, default, step] and a result renderer.
export const calculators = {
  paint: {
    title: 'Paint calculator',
    fields: [['length', 'Room length (ft)', 12], ['width', 'Room width (ft)', 12], ['height', 'Wall height (ft)', 8], ['openings', 'Doors and windows (ft²)', 40], ['coats', 'Coats', 2], ['coverage', 'Coverage per gallon (ft²)', 350]],
    show: r => [[r.gallons + ' gal', 'Paint to buy'], [fixed(r.area) + ' ft²', 'Wall area'], ['10%', 'Waste included']],
    note: 'Walls only. Check the coverage printed on your paint can.'
  },
  floor: {
    title: 'Flooring box calculator',
    fields: [['area', 'Floor area (ft²)', 675], ['waste', 'Waste (%)', 10], ['box', 'Coverage per box (ft²)', 24], ['price', 'Price per box ($)', 48]],
    show: r => [[String(r.boxes), 'Boxes to order'], [fixed(r.gross) + ' ft²', 'Area with waste'], [usd(r.cost), 'Material cost']],
    note: 'Use 10% waste for straight lays and 15% or more for diagonal or herringbone.'
  },
  food: {
    title: 'Menu price calculator',
    fields: [['batch', 'Batch ingredient cost ($)', 11.32], ['portions', 'Portions', 8], ['target', 'Target food cost (%)', 30], ['menu', 'Current menu price ($, optional)', 0]],
    show: r => [[usd(r.price), 'Menu price at target'], [usd(r.each), 'Cost per portion'], [r.current === null ? '—' : fixed(r.current, 1) + '%', 'Current food cost']],
    note: 'Food cost % = cost per portion ÷ menu price. Labor and overhead are separate.'
  },
  fees: {
    title: 'Card processing rate calculator',
    fields: [['sales', 'Card sales this month ($)', 50000], ['fees', 'Total fees on the statement ($)', 1450], ['transactions', 'Transactions', 1000], ['rate', 'Quoted rate (%, optional)', 2.6], ['per', 'Quoted fee per transaction ($)', 0.1], ['monthly', 'Quoted monthly charges ($)', 10]],
    show: r => [[fixed(r.effective, 3) + '%', 'Your effective rate'], [r.quoted === null ? '—' : usd(r.quoted), 'Quote on the same month'], [r.difference === null ? '—' : (r.difference >= 0 ? 'Saves ' : 'Costs ') + usd(Math.abs(r.difference)), 'Monthly difference']],
    note: 'Effective rate = all processing fees ÷ card sales, from one statement.'
  },
  cleaning: {
    title: 'Cleaning price calculator',
    fields: [['hours', 'Worker-hours on site', 7], ['wage', 'Pay per worker-hour ($)', 24], ['supplies', 'Supplies and travel ($)', 21], ['margin', 'Margin to keep (%)', 35]],
    show: r => [[usd(r.price), 'Quote (rounded up to $5)'], [usd(r.cost), 'Your cost'], [fixed(r.kept, 1) + '%', 'Margin kept']],
    note: 'Worker-hours = hours on site × people on the crew.'
  },
  order: {
    title: 'Materials order calculator',
    fields: [['count', 'Counted on the plans', 12], ['spare', 'Spare (%)', 5], ['price', 'Unit price ($)', 35]],
    show: r => [[String(r.qty), 'Quantity to order'], [usd(r.cost), 'Material cost'], ['Rounded up', 'Whole units']],
    note: 'Count every sheet once. Remove superseded revisions first.'
  }
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

export function mount(el) {
  const id = el.dataset.calc, calc = calculators[id];
  if (!calc) return;
  const uid = 'c' + Math.random().toString(36).slice(2, 7);
  el.classList.add('calc');
  el.innerHTML = '<div class="calc-fields">' + calc.fields.map(([k, label, v]) =>
    '<label for="' + uid + k + '">' + esc(label) + '<input id="' + uid + k + '" data-k="' + k + '" type="number" inputmode="decimal" step="any" min="0" value="' + v + '"></label>').join('') +
    '</div><div class="calc-out" aria-live="polite"></div><p class="calc-note">' + esc(calc.note) + '</p>';
  const out = el.querySelector('.calc-out');
  const run = () => {
    const input = {};
    for (const i of el.querySelectorAll('input')) if (i.value !== '') input[i.dataset.k] = Number(i.value);
    try {
      out.innerHTML = calc.show(formulas[id](input)).map(([v, l], n) => '<div' + (n ? '' : ' class="main"') + '><b>' + esc(v) + '</b><span>' + esc(l) + '</span></div>').join('');
    } catch (e) { out.innerHTML = '<p class="calc-error">' + esc(e.message) + '</p>'; }
  };
  el.addEventListener('input', run);
  run();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-calc]').forEach(mount);
