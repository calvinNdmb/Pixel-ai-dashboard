/* Pixel sans Pi only. Mirror pixel/variantes.py: the camera reads a calculation, then the
   phone makes the variations and computes every answer itself. No image, answer supplied
   by the reader, or unparsed text goes into the game. */
window.PixelVariantes = (() => {
const KIND = { '+': 'addition', '−': 'soustraction', '×': 'table', '÷': 'division' };
const digits = n => String(n).length;
const width = (n, delta) => Math.min(4, Math.max(1, digits(n) + delta));
const range = n => [10 ** (n - 1), 10 ** n - 1];
const NORMAL = { '-': '−', '–': '−', '—': '−', x: '×', X: '×', '*': '×', '·': '×', '⋅': '×', '/': '÷', ':': '÷' };
const FORM = /^(\d{1,4}|\d \d{3}) *([+−–—×÷xX*·⋅/:-]) *(\d{1,4}|\d \d{3})(?: *\?| *= *(?:[?□…._]+|\d{1,8}|\d{1,3}(?: \d{3}){1,2})?)?$/;
const carry = (x, y, input, minus) => minus ? x - y - input < 0 : x + y + input >= 10;
const column = (n, i) => Math.floor(n / 10 ** i) % 10;
function profile(expression) {
  const match = typeof expression === 'string' && expression.length <= 80 && expression.trim().replace(/[ \t\u00a0\u202f]+/g, ' ').match(FORM);
  if (!match) throw new Error('Écris un calcul avec deux entiers de 0 à 9 999, par exemple 38 + 27 ou 56 ÷ 7.');
  const a = Number(match[1].replace(/\s/g, '')), b = Number(match[3].replace(/\s/g, '')), op = NORMAL[match[2]] || match[2];
  if (op === '−' && a < b) throw new Error('Choisis une soustraction dont le résultat est positif ou nul.');
  if (op === '÷' && !b) throw new Error('Impossible de diviser par zéro.');
  if (op === '÷' && a % b) throw new Error('Choisis une division qui tombe juste, sans reste.');
  const flags = [];
  if (op === '+' || op === '−') {
    for (let i = 0; i < Math.max(digits(a), digits(b)); i++) {
      flags.push(carry(column(a, i), column(b, i), Number(flags[i - 1] || 0), op === '−'));
    }
  }
  const table = op === '×' ? (a >= 1 && a <= 12 ? a : b >= 1 && b <= 12 ? b : null) : null;
  return { a, b, op, flags, table };
}
function analyse(expression) {
  const { a, b, op, table, flags } = profile(expression);
  const label = n => digits(n) + (digits(n) === 1 ? ' chiffre' : ' chiffres');
  const size = label(a) + ' et ' + label(b);
  let description;
  if (op === '÷') description = 'Division exacte par ' + b;
  else if (table) description = 'Table de ' + table;
  else {
    description = { '+': 'Addition', '−': 'Soustraction', '×': 'Multiplication' }[op] + ' · ' + size;
    if (flags.length) description += (flags.some(Boolean) ? ' avec ' : ' sans ') + (op === '+' ? 'retenue' : 'emprunt');
  }
  return { expression: a + ' ' + op + ' ' + b, kind: KIND[op], description };
}

// All combinations are indexed, never materialized. Each part describes one column
// of an addition/subtraction, or one factor of a multiplication/division.
function product(parts, pair) {
  const count = parts.reduce((n, part) => n * part.count, 1);
  function at(i) {
    return pair(parts.map(part => {
      const value = part.at(i % part.count);
      i = Math.floor(i / part.count);
      return value;
    }));
  }
  return { count, at };
}
const interval = ([lo, hi]) => ({ count: Math.max(0, hi - lo + 1), at: i => lo + i });
function sums({ a, b, op, flags }, delta) {
  const left = width(a, delta), right = width(b, delta), minus = op === '−', parts = [];
  let input = 0;
  for (let i = 0; i < Math.max(left, right); i++) {
    const wanted = !delta ? flags[i] : delta > 0 && i < Math.min(left, right) && !(minus && i === left - 1);
    const pairs = [];
    for (let x = i === left - 1 ? 1 : 0; x <= (i < left ? 9 : 0); x++) {
      for (let y = i === right - 1 ? 1 : 0; y <= (i < right ? 9 : 0); y++) {
        if (carry(x, y, input, minus) === wanted) pairs.push([x * 10 ** i, y * 10 ** i]);
      }
    }
    parts.push({ count: pairs.length, at: j => pairs[j] });
    input = Number(wanted);
  }
  return product(parts, columns => columns.reduce(([x, y], [u, v]) => [x + u, y + v], [0, 0]));
}
function candidates(p, delta) {
  const { a, b, op, table } = p;
  if (op === '+' || op === '−') return sums(p, delta);
  const varying = n => n > 12 ? range(width(n, delta)) : delta < 0 ? [1, 6] : delta > 0 ? [13, 99] : [1, 12];
  if (op === '÷') {
    const [lo, hi] = varying(a / b);
    if (lo * b > 9999) throw new Error('Cette division est déjà très grande. Choisis une autre difficulté.');
    return product([interval([lo, Math.min(hi, Math.floor(9999 / b))])], ([q]) => [b * q, b]);
  }
  if (table) return product([interval(varying(table === a ? b : a))], ([n]) => table === a ? [table, n] : [n, table]);
  return product([interval(range(width(a, delta))), interval(range(width(b, delta)))], values => values);
}

function question([a, b], op) {
  const text = a + ' ' + op + ' ' + b;
  let ans, wrong, hint, explication;
  if (op === '+' || op === '−') {
    const minus = op === '−', step = 10 ** (digits(b) - 1), rest = b % step, first = b - rest;
    ans = minus ? a - b : a + b;
    const middle = minus ? a - first : a + first;
    wrong = [ans + 10, ans - 10, ans + 1];
    hint = b < 10 ? 'Pars de ' + a + (minus ? ' et recule de ' : ' et avance de ') + b + '.' : 'Commence par les unités.';
    if (profile(text).flags.some(Boolean)) hint += minus ? ' Emprunte à la colonne de gauche si besoin.' : ' Pense à la retenue.';
    explication = text + ' = ' + ans + '.';
    if (rest) explication += ' D’abord ' + a + ' ' + op + ' ' + first + ' = ' + middle + ', puis ' + middle + ' ' + op + ' ' + rest + ' = ' + ans + '.';
    else if (minus) explication += ' Vérifie avec ' + ans + ' + ' + b + ' = ' + a + '.';
  } else if (op === '×') {
    ans = a * b;
    wrong = [ans + a, ans - a, ans + b, a + b];
    hint = 'Décompose un des facteurs en une somme plus simple.';
    explication = text + ' = ' + ans + '.';
    if (b > 1) explication += ' D’abord ' + a + ' × ' + (b - 1) + ' = ' + (ans - a) + ', puis ajoute ' + a + '.';
  } else {
    ans = a / b;
    wrong = [ans - 1, ans + 1, ans + 10];
    hint = 'Quel nombre multiplié par ' + b + ' donne ' + a + ' ?';
    explication = text + ' = ' + ans + ' car ' + b + ' × ' + ans + ' = ' + a + '.';
  }
  return { q: text + ' = ?', ans, wrong, hint, explication };
}

function serie({ expression, nombre = 5, difficulte = 'identique' }, previous = []) {
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 10) throw new Error('Choisis entre 1 et 10 exercices.');
  if (!['facile', 'identique', 'difficile'].includes(difficulte)) throw new Error('Choisis une difficulté proposée.');
  const p = profile(expression), { a, b, op } = p;
  const key = ([x, y]) => (op === '+' || op === '×') && x > y ? y + ':' + x : x + ':' + y;
  const seen = new Set([key([a, b])]), pairs = [], repeats = [];
  const { count, at } = candidates(p, { facile: -1, identique: 0, difficile: 1 }[difficulte]);
  // Partial Fisher-Yates: a small number of draws, including when there are millions of possibilities.
  const swaps = new Map();
  for (let end = count; end && pairs.length < nombre; end--) {
    const i = Math.floor(Math.random() * end), pair = at(swaps.get(i) ?? i);
    swaps.set(i, swaps.get(end - 1) ?? end - 1);
    const id = key(pair);
    if (seen.has(id)) continue;
    seen.add(id);
    (previous.includes(id) ? repeats : pairs).push(pair);
  }
  // With a small table, reuse only as many of the oldest questions as needed.
  repeats.sort((u, v) => previous.indexOf(key(u)) - previous.indexOf(key(v)));
  pairs.push(...repeats.slice(0, nombre - pairs.length));
  if (pairs.length < nombre) throw new Error('Pas assez de calculs différents. Choisis une série plus courte ou change la difficulté.');
  return { kind: KIND[op], items: pairs.map(pair => question(pair, op)), previous: pairs.map(key) };
}
return { analyse, serie };
})();
