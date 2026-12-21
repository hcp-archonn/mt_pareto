import { CHARACTER_MAP, isTrivialThreeMaxBuild } from '../data/marioTennisStats.js';

const KEYWORDS = new Set([
  'where',
  'sort',
  'order',
  'by',
  'asc',
  'desc',
  'limit',
  'and',
  'or',
  'not',
  'in',
  'true',
  'false',
]);

const STRING_LITERALS = new Set([
  'alex',
  'nina',
  'harry',
  'kate',
  'normal',
  'large',
  'small',
  'iron',
  'gold',
  'silver',
  'drive',
  'light',
]);

const FIELD_ACCESSORS = {
  // 11 individual sub-stats (1..10)
  top: (b) => b.subStats.top,
  slice: (b) => b.subStats.slice,
  angle: (b) => b.subStats.angle,
  placement: (b) => b.subStats.placement,
  serve: (b) => b.subStats.serve,
  stroke: (b) => b.subStats.stroke,
  volley: (b) => b.subStats.volley,
  speed: (b) => b.subStats.speed,
  spd: (b) => b.subStats.speed,
  dash: (b) => b.subStats.dash,
  reaction: (b) => b.subStats.reaction,
  react: (b) => b.subStats.reaction,
  stop: (b) => b.subStats.stop,

  // Category averages (1..10)
  spin: (b) => b.categoryAvgs.spin,
  spin_avg: (b) => b.categoryAvgs.spin,
  spn: (b) => b.categoryAvgs.spin,
  spn_avg: (b) => b.categoryAvgs.spin,

  control: (b) => b.categoryAvgs.control,
  ctrl: (b) => b.categoryAvgs.control,
  control_avg: (b) => b.categoryAvgs.control,
  ctrl_avg: (b) => b.categoryAvgs.control,
  ctr: (b) => b.categoryAvgs.control,
  ctr_avg: (b) => b.categoryAvgs.control,

  power: (b) => b.categoryAvgs.power,
  pwr: (b) => b.categoryAvgs.power,
  power_avg: (b) => b.categoryAvgs.power,
  pwr_avg: (b) => b.categoryAvgs.power,

  speed_avg: (b) => b.categoryAvgs.speed,
  spd_avg: (b) => b.categoryAvgs.speed,

  // Category sums (Spin /20, Control /20, Power /30, Speed /40)
  spin_sum: (b) => b.categorySums.spin,
  spn_sum: (b) => b.categorySums.spin,
  control_sum: (b) => b.categorySums.control,
  ctrl_sum: (b) => b.categorySums.control,
  ctr_sum: (b) => b.categorySums.control,
  power_sum: (b) => b.categorySums.power,
  pwr_sum: (b) => b.categorySums.power,
  speed_sum: (b) => b.categorySums.speed,
  spd_sum: (b) => b.categorySums.speed,

  // Totals, level, variants, and derived flags
  total: (b) => b.balancedTotal,
  balanced: (b) => b.balancedTotal,
  balanced_total: (b) => b.balancedTotal,
  balancedtotal: (b) => b.balancedTotal,
  total_stats: (b) => b.totalStats,
  totalstats: (b) => b.totalStats,
  stat_sum: (b) => b.totalStats,
  stats_sum: (b) => b.totalStats,

  level: (b) => b.level,
  lv: (b) => b.level,

  variants: (b) => b.variants.length,
  variant_count: (b) => b.variants.length,
  levels_count: (b) => b.alsoAtLevels.length,

  nontrivial: (b) => !isTrivialThreeMaxBuild(b.categoryAvgs),
  trivial: (b) => isTrivialThreeMaxBuild(b.categoryAvgs),
  can_equip: (b) => Boolean(CHARACTER_MAP[b.characterId]?.canEquip),
  has_gear: (b) => b.equipment.racket !== 'normal' || b.equipment.shoes !== 'normal',

  // Allocated stat points & internal group scores
  spin_pts: (b) => b.points.spin,
  control_pts: (b) => b.points.control,
  ctrl_pts: (b) => b.points.control,
  power_pts: (b) => b.points.power,
  pwr_pts: (b) => b.points.power,
  speed_pts: (b) => b.points.speed,
  spd_pts: (b) => b.points.speed,
  points: (b) => b.points.spin + b.points.control + b.points.power + b.points.speed,
  spent_pts: (b) => b.points.spin + b.points.control + b.points.power + b.points.speed,

  spin_score: (b) => b.scores.spin,
  control_score: (b) => b.scores.control,
  power_score: (b) => b.scores.power,
  speed_score: (b) => b.scores.speed,

  // Character & equipment identifiers
  character: (b) => b.characterId,
  char: (b) => b.characterId,
  characterid: (b) => b.characterId,
  racket: (b) => b.equipment.racket,
  shoes: (b) => b.equipment.shoes,

  // Dotted namespaces (shorthand & build shape)
  'sub.top': (b) => b.subStats.top,
  'sub.slice': (b) => b.subStats.slice,
  'sub.angle': (b) => b.subStats.angle,
  'sub.placement': (b) => b.subStats.placement,
  'sub.serve': (b) => b.subStats.serve,
  'sub.stroke': (b) => b.subStats.stroke,
  'sub.volley': (b) => b.subStats.volley,
  'sub.speed': (b) => b.subStats.speed,
  'sub.dash': (b) => b.subStats.dash,
  'sub.reaction': (b) => b.subStats.reaction,
  'sub.stop': (b) => b.subStats.stop,

  'substats.top': (b) => b.subStats.top,
  'substats.slice': (b) => b.subStats.slice,
  'substats.angle': (b) => b.subStats.angle,
  'substats.placement': (b) => b.subStats.placement,
  'substats.serve': (b) => b.subStats.serve,
  'substats.stroke': (b) => b.subStats.stroke,
  'substats.volley': (b) => b.subStats.volley,
  'substats.speed': (b) => b.subStats.speed,
  'substats.dash': (b) => b.subStats.dash,
  'substats.reaction': (b) => b.subStats.reaction,
  'substats.stop': (b) => b.subStats.stop,

  'avg.spin': (b) => b.categoryAvgs.spin,
  'avg.control': (b) => b.categoryAvgs.control,
  'avg.power': (b) => b.categoryAvgs.power,
  'avg.speed': (b) => b.categoryAvgs.speed,

  'categoryavgs.spin': (b) => b.categoryAvgs.spin,
  'categoryavgs.control': (b) => b.categoryAvgs.control,
  'categoryavgs.power': (b) => b.categoryAvgs.power,
  'categoryavgs.speed': (b) => b.categoryAvgs.speed,

  'sum.spin': (b) => b.categorySums.spin,
  'sum.control': (b) => b.categorySums.control,
  'sum.power': (b) => b.categorySums.power,
  'sum.speed': (b) => b.categorySums.speed,

  'categorysums.spin': (b) => b.categorySums.spin,
  'categorysums.control': (b) => b.categorySums.control,
  'categorysums.power': (b) => b.categorySums.power,
  'categorysums.speed': (b) => b.categorySums.speed,

  'pts.spin': (b) => b.points.spin,
  'pts.control': (b) => b.points.control,
  'pts.power': (b) => b.points.power,
  'pts.speed': (b) => b.points.speed,

  'points.spin': (b) => b.points.spin,
  'points.control': (b) => b.points.control,
  'points.power': (b) => b.points.power,
  'points.speed': (b) => b.points.speed,

  'score.spin': (b) => b.scores.spin,
  'score.control': (b) => b.scores.control,
  'score.power': (b) => b.scores.power,
  'score.speed': (b) => b.scores.speed,

  'scores.spin': (b) => b.scores.spin,
  'scores.control': (b) => b.scores.control,
  'scores.power': (b) => b.scores.power,
  'scores.speed': (b) => b.scores.speed,

  'equipment.racket': (b) => b.equipment.racket,
  'equipment.shoes': (b) => b.equipment.shoes,
};

const SUGGESTABLE_FIELDS = [
  'top',
  'slice',
  'angle',
  'placement',
  'serve',
  'stroke',
  'volley',
  'speed',
  'dash',
  'reaction',
  'stop',
  'spin',
  'control',
  'power',
  'speed_avg',
  'spin_sum',
  'control_sum',
  'power_sum',
  'speed_sum',
  'total',
  'total_stats',
  'level',
  'character',
  'racket',
  'shoes',
  'spin_pts',
  'control_pts',
  'power_pts',
  'speed_pts',
  'variants',
  'nontrivial',
  'can_equip',
  'has_gear',
];

const FUNCTIONS = {
  min: { minArgs: 1, maxArgs: Infinity },
  max: { minArgs: 1, maxArgs: Infinity },
  sum: { minArgs: 1, maxArgs: Infinity },
  avg: { minArgs: 1, maxArgs: Infinity },
  abs: { minArgs: 1, maxArgs: 1 },
  round: { minArgs: 1, maxArgs: 2 },
  floor: { minArgs: 1, maxArgs: 1 },
  ceil: { minArgs: 1, maxArgs: 1 },
  clamp: { minArgs: 3, maxArgs: 3 },
  if: { minArgs: 3, maxArgs: 3 },
};

class QueryParseError extends Error {
  constructor(message, col, endCol = col) {
    super(message);
    this.col = col;
    this.endCol = endCol;
  }
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 4;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function suggestClosestField(name) {
  const lower = name.toLowerCase();
  let best = null;
  let bestDist = 3;
  for (const candidate of SUGGESTABLE_FIELDS) {
    const d = editDistance(lower, candidate);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
}

function isIdentPart(ch) {
  return isIdentStart(ch) || isDigit(ch);
}

function tokenize(input) {
  const tokens = [];
  const len = input.length;
  let i = 0;

  while (i < len) {
    const ch = input[i];

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i++;
      continue;
    }

    const startCol = i + 1;

    // Number literal (e.g. 8, 8.5, .5)
    if (isDigit(ch) || (ch === '.' && i + 1 < len && isDigit(input[i + 1]))) {
      let end = i;
      let sawDot = false;
      while (end < len) {
        const c = input[end];
        if (isDigit(c)) {
          end++;
        } else if (c === '.' && !sawDot) {
          sawDot = true;
          end++;
        } else {
          break;
        }
      }
      if (end < len && input[end] === '.') {
        throw new QueryParseError(
          'Unexpected extra decimal point in number',
          end + 1,
        );
      }
      if (end < len && isIdentStart(input[end])) {
        throw new QueryParseError(
          `Unexpected character "${input[end]}" right after number "${input.slice(i, end)}"`,
          end + 1,
        );
      }
      const raw = input.slice(i, end);
      const val = Number(raw);
      if (!Number.isFinite(val)) {
        throw new QueryParseError(`Invalid number "${raw}"`, startCol, end);
      }
      tokens.push({ type: 'NUMBER', value: val, raw, col: startCol, endCol: end });
      i = end;
      continue;
    }

    // Quoted string literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let str = '';
      let closed = false;
      while (j < len) {
        const c = input[j];
        if (c === '\\' && j + 1 < len) {
          str += input[j + 1];
          j += 2;
          continue;
        }
        if (c === quote) {
          closed = true;
          j++;
          break;
        }
        str += c;
        j++;
      }
      if (!closed) {
        throw new QueryParseError(
          `Unterminated string literal starting at col ${startCol}`,
          startCol,
        );
      }
      tokens.push({
        type: 'STRING',
        value: str,
        raw: input.slice(i, j),
        col: startCol,
        endCol: j,
      });
      i = j;
      continue;
    }

    // Multi-char operators
    const two = input.slice(i, i + 2);
    if (
      two === '&&' ||
      two === '||' ||
      two === '!=' ||
      two === '<>' ||
      two === '<=' ||
      two === '>=' ||
      two === '==' ||
      two === '**'
    ) {
      tokens.push({
        type: 'OP',
        value: two,
        raw: two,
        col: startCol,
        endCol: i + 2,
      });
      i += 2;
      continue;
    }

    // Single-char operators & punctuation
    if ('+-*/%^<>=!(),'.includes(ch)) {
      const type = ch === '(' || ch === ')' || ch === ',' ? ch : 'OP';
      tokens.push({
        type,
        value: ch,
        raw: ch,
        col: startCol,
        endCol: i + 1,
      });
      i++;
      continue;
    }

    // Identifiers / keywords (optionally one dotted member)
    if (isIdentStart(ch)) {
      let end = i + 1;
      while (end < len && isIdentPart(input[end])) end++;
      if (end < len && input[end] === '.') {
        if (end + 1 >= len || !isIdentStart(input[end + 1])) {
          throw new QueryParseError(
            `Expected property name after "." at col ${end + 1}`,
            end + 1,
          );
        }
        end++;
        while (end < len && isIdentPart(input[end])) end++;
      }
      const raw = input.slice(i, end);
      const lower = raw.toLowerCase();
      if (KEYWORDS.has(lower)) {
        tokens.push({
          type: 'KW',
          value: lower,
          raw,
          col: startCol,
          endCol: end,
        });
      } else {
        tokens.push({
          type: 'IDENT',
          value: lower,
          raw,
          col: startCol,
          endCol: end,
        });
      }
      i = end;
      continue;
    }

    throw new QueryParseError(
      `Unexpected character "${ch}" at col ${startCol}`,
      startCol,
    );
  }

  tokens.push({
    type: 'EOF',
    value: '',
    raw: '',
    col: len + 1,
    endCol: len + 1,
  });
  return tokens;
}

function toNum(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return NaN;
}

function isTruthy(v) {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return !Number.isNaN(v) && v !== 0;
  if (typeof v === 'string') return v.length > 0;
  return Boolean(v);
}

function eqValues(a, b) {
  if (typeof a === 'string' && typeof b === 'string') {
    return a.toLowerCase() === b.toLowerCase();
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b;
  }
  if (typeof a === 'string' || typeof b === 'string') {
    return false;
  }
  const na = toNum(a);
  const nb = toNum(b);
  if (Number.isNaN(na) || Number.isNaN(nb)) return false;
  return na === nb;
}

function cmpValues(a, b) {
  if (typeof a === 'string' && typeof b === 'string') {
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    return la < lb ? -1 : la > lb ? 1 : 0;
  }
  if (typeof a === 'string' || typeof b === 'string') {
    return NaN;
  }
  const na = toNum(a);
  const nb = toNum(b);
  if (Number.isNaN(na) || Number.isNaN(nb)) return NaN;
  return na - nb;
}

function compareSortKeys(a, b, dirMult) {
  if (typeof a === 'string' && typeof b === 'string') {
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    if (la < lb) return -1 * dirMult;
    if (la > lb) return 1 * dirMult;
    return 0;
  }
  const na = toNum(a);
  const nb = toNum(b);
  const aBad = Number.isNaN(na);
  const bBad = Number.isNaN(nb);
  if (aBad && bBad) return 0;
  if (aBad) return 1;
  if (bBad) return -1;
  if (na < nb) return -1 * dirMult;
  if (na > nb) return 1 * dirMult;
  return 0;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }

  consume() {
    const tok = this.peek();
    if (tok.type !== 'EOF') this.pos++;
    return tok;
  }

  isKw(kw, offset = 0) {
    const tok = this.peek(offset);
    return tok.type === 'KW' && tok.value === kw;
  }

  isOp(op, offset = 0) {
    const tok = this.peek(offset);
    return tok.type === 'OP' && tok.value === op;
  }

  isClauseStart() {
    return (
      this.isKw('sort') ||
      this.isKw('order') ||
      this.isKw('limit')
    );
  }

  parseProgram() {
    let predicateFn = null;
    let sortItems = null;
    let limit = null;

    const sawWhere = this.isKw('where');
    if (sawWhere) {
      const whereTok = this.consume();
      if (this.peek().type === 'EOF' || this.isClauseStart()) {
        throw new QueryParseError(
          `Expected filter condition after "where" at col ${whereTok.endCol}`,
          whereTok.endCol + 1,
        );
      }
      const predEval = this.parseExpr();
      predicateFn = (build) => isTruthy(predEval(build));
    } else if (this.peek().type !== 'EOF' && !this.isClauseStart()) {
      const predEval = this.parseExpr();
      predicateFn = (build) => isTruthy(predEval(build));
    }

    if (this.isKw('sort') || this.isKw('order')) {
      const sortTok = this.consume();
      if (sortTok.value === 'order') {
        if (!this.isKw('by')) {
          const next = this.peek();
          throw new QueryParseError(
            `Expected "by" after "order" at col ${next.col}`,
            next.col,
          );
        }
        this.consume();
      } else if (this.isKw('by')) {
        this.consume();
      }

      sortItems = [];
      while (true) {
        if (this.peek().type === 'EOF' || this.isKw('limit')) {
          throw new QueryParseError(
            `Expected sort expression at col ${this.peek().col}`,
            this.peek().col,
          );
        }
        const exprEval = this.parseExpr();
        let dir = 'desc';
        if (this.isKw('asc')) {
          this.consume();
          dir = 'asc';
        } else if (this.isKw('desc')) {
          this.consume();
          dir = 'desc';
        }
        sortItems.push({
          evalFn: exprEval,
          dirMult: dir === 'desc' ? -1 : 1,
        });
        if (this.peek().type === ',') {
          this.consume();
          continue;
        }
        break;
      }
    }

    if (this.isKw('limit')) {
      this.consume();
      const numTok = this.peek();
      if (numTok.type !== 'NUMBER' || !Number.isInteger(numTok.value) || numTok.value < 1) {
        throw new QueryParseError(
          `Expected a positive whole number after "limit" at col ${numTok.col}`,
          numTok.col,
        );
      }
      this.consume();
      limit = numTok.value;
    }

    const tail = this.peek();
    if (tail.type !== 'EOF') {
      throw new QueryParseError(
        `Unexpected "${tail.raw || tail.value}" at col ${tail.col}`,
        tail.col,
        tail.endCol,
      );
    }

    let sortComparator = null;
    if (sortItems && sortItems.length > 0) {
      const items = sortItems;
      sortComparator = (a, b) => {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const cmp = compareSortKeys(item.evalFn(a), item.evalFn(b), item.dirMult);
          if (cmp !== 0) return cmp;
        }
        return b.balancedTotal - a.balancedTotal || a.level - b.level;
      };
    }

    return {
      predicateFn,
      sortComparator,
      limit,
    };
  }

  parseExpr() {
    return this.parseOr();
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.isKw('or') || this.isOp('||')) {
      this.consume();
      const l = left;
      const r = this.parseAnd();
      left = (b) => isTruthy(l(b)) || isTruthy(r(b));
    }
    return left;
  }

  parseAnd() {
    let left = this.parseNot();
    while (this.isKw('and') || this.isOp('&&')) {
      this.consume();
      const l = left;
      const r = this.parseNot();
      left = (b) => isTruthy(l(b)) && isTruthy(r(b));
    }
    return left;
  }

  parseNot() {
    if (this.isKw('not') || this.isOp('!')) {
      this.consume();
      const inner = this.parseNot();
      return (b) => !isTruthy(inner(b));
    }
    return this.parseComparison();
  }

  parseComparison() {
    let left = this.parseAddSub();

    while (true) {
      // [not] in (a, b, ...)
      if (
        this.isKw('in') ||
        (this.isKw('not') && this.isKw('in', 1))
      ) {
        let negated = false;
        if (this.isKw('not')) {
          this.consume();
          negated = true;
        }
        const inTok = this.consume();
        if (this.peek().type !== '(') {
          throw new QueryParseError(
            `Expected "(" after "in" at col ${this.peek().col}`,
            inTok.col,
          );
        }
        this.consume();
        const itemFns = [];
        if (this.peek().type !== ')') {
          while (true) {
            itemFns.push(this.parseExpr());
            if (this.peek().type === ',') {
              this.consume();
              continue;
            }
            break;
          }
        } else {
          throw new QueryParseError(
            `Empty list in "in (...)" at col ${this.peek().col}`,
            this.peek().col,
          );
        }
        if (this.peek().type !== ')') {
          throw new QueryParseError(
            `Expected ")" to close "in (...)" at col ${this.peek().col}`,
            this.peek().col,
          );
        }
        this.consume();
        const l = left;
        left = (b) => {
          const target = l(b);
          let matched = false;
          for (let i = 0; i < itemFns.length; i++) {
            if (eqValues(target, itemFns[i](b))) {
              matched = true;
              break;
            }
          }
          return negated ? !matched : matched;
        };
        continue;
      }

      const opTok = this.peek();
      if (
        opTok.type === 'OP' &&
        (opTok.value === '=' ||
          opTok.value === '==' ||
          opTok.value === '!=' ||
          opTok.value === '<>' ||
          opTok.value === '<' ||
          opTok.value === '<=' ||
          opTok.value === '>' ||
          opTok.value === '>=')
      ) {
        this.consume();
        const right = this.parseAddSub();
        const l = left;
        const r = right;
        switch (opTok.value) {
          case '=':
          case '==':
            left = (b) => eqValues(l(b), r(b));
            break;
          case '!=':
          case '<>':
            left = (b) => !eqValues(l(b), r(b));
            break;
          case '<':
            left = (b) => {
              const d = cmpValues(l(b), r(b));
              return !Number.isNaN(d) && d < 0;
            };
            break;
          case '<=':
            left = (b) => {
              const d = cmpValues(l(b), r(b));
              return !Number.isNaN(d) && d <= 0;
            };
            break;
          case '>':
            left = (b) => {
              const d = cmpValues(l(b), r(b));
              return !Number.isNaN(d) && d > 0;
            };
            break;
          case '>=':
            left = (b) => {
              const d = cmpValues(l(b), r(b));
              return !Number.isNaN(d) && d >= 0;
            };
            break;
        }
        continue;
      }

      break;
    }

    return left;
  }

  parseAddSub() {
    let left = this.parseMulDiv();
    while (this.isOp('+') || this.isOp('-')) {
      const op = this.consume().value;
      const right = this.parseMulDiv();
      const l = left;
      const r = right;
      if (op === '+') {
        left = (b) => toNum(l(b)) + toNum(r(b));
      } else {
        left = (b) => toNum(l(b)) - toNum(r(b));
      }
    }
    return left;
  }

  parseMulDiv() {
    let left = this.parseUnary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) {
      const op = this.consume().value;
      const right = this.parseUnary();
      const l = left;
      const r = right;
      if (op === '*') {
        left = (b) => toNum(l(b)) * toNum(r(b));
      } else if (op === '/') {
        left = (b) => {
          const denom = toNum(r(b));
          return denom === 0 ? NaN : toNum(l(b)) / denom;
        };
      } else {
        left = (b) => {
          const denom = toNum(r(b));
          return denom === 0 ? NaN : toNum(l(b)) % denom;
        };
      }
    }
    return left;
  }

  parseUnary() {
    if (this.isOp('+') || this.isOp('-')) {
      const op = this.consume().value;
      const inner = this.parseUnary();
      if (op === '+') return (b) => toNum(inner(b));
      return (b) => -toNum(inner(b));
    }
    return this.parsePow();
  }

  parsePow() {
    const base = this.parsePrimary();
    if (this.isOp('^') || this.isOp('**')) {
      this.consume();
      const exp = this.parseUnary();
      return (b) => Math.pow(toNum(base(b)), toNum(exp(b)));
    }
    return base;
  }

  parsePrimary() {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.consume();
      const val = tok.value;
      return () => val;
    }

    if (tok.type === 'STRING') {
      this.consume();
      const val = tok.value;
      return () => val;
    }

    if (tok.type === 'KW' && tok.value === 'true') {
      this.consume();
      return () => true;
    }

    if (tok.type === 'KW' && tok.value === 'false') {
      this.consume();
      return () => false;
    }

    if (tok.type === '(') {
      this.consume();
      if (this.peek().type === ')') {
        throw new QueryParseError(
          `Empty parentheses "()" at col ${tok.col}`,
          tok.col,
        );
      }
      const inner = this.parseExpr();
      if (this.peek().type !== ')') {
        throw new QueryParseError(
          `Expected closing ")" at col ${this.peek().col}`,
          this.peek().col,
        );
      }
      this.consume();
      return inner;
    }

    if (tok.type === 'IDENT') {
      this.consume();

      // Function call
      if (this.peek().type === '(') {
        this.consume();
        const fnMeta = FUNCTIONS[tok.value];
        if (!fnMeta) {
          throw new QueryParseError(
            `Unknown function "${tok.raw}()" at col ${tok.col}`,
            tok.col,
            tok.endCol,
          );
        }
        const args = [];
        if (this.peek().type !== ')') {
          while (true) {
            args.push(this.parseExpr());
            if (this.peek().type === ',') {
              this.consume();
              continue;
            }
            break;
          }
        }
        if (this.peek().type !== ')') {
          throw new QueryParseError(
            `Expected closing ")" for ${tok.raw}(...) at col ${this.peek().col}`,
            this.peek().col,
          );
        }
        this.consume();

        if (args.length < fnMeta.minArgs || args.length > fnMeta.maxArgs) {
          const expected =
            fnMeta.minArgs === fnMeta.maxArgs
              ? `${fnMeta.minArgs}`
              : fnMeta.maxArgs === Infinity
                ? `at least ${fnMeta.minArgs}`
                : `${fnMeta.minArgs}–${fnMeta.maxArgs}`;
          throw new QueryParseError(
            `Function ${tok.raw}() expects ${expected} argument${fnMeta.minArgs === 1 && fnMeta.maxArgs === 1 ? '' : 's'}, got ${args.length}`,
            tok.col,
            tok.endCol,
          );
        }

        return compileFunctionCall(tok.value, args);
      }

      // Field accessor
      const accessor = FIELD_ACCESSORS[tok.value];
      if (accessor) {
        return accessor;
      }

      // Unquoted character / equipment string literal
      if (STRING_LITERALS.has(tok.value)) {
        const strVal = tok.value;
        return () => strVal;
      }

      const suggestion = suggestClosestField(tok.value);
      const hint = suggestion ? ` — did you mean "${suggestion}"?` : '';
      throw new QueryParseError(
        `Unknown field "${tok.raw}" at col ${tok.col}${hint}`,
        tok.col,
        tok.endCol,
      );
    }

    if (tok.type === 'EOF') {
      throw new QueryParseError(
        `Unexpected end of query at col ${tok.col}`,
        tok.col,
      );
    }

    throw new QueryParseError(
      `Expected a stat, number, or "(" near "${tok.raw || tok.value}" at col ${tok.col}`,
      tok.col,
      tok.endCol,
    );
  }
}

function compileFunctionCall(name, args) {
  switch (name) {
    case 'min':
      return (b) => {
        let m = toNum(args[0](b));
        for (let i = 1; i < args.length; i++) {
          const v = toNum(args[i](b));
          if (Number.isNaN(v)) return NaN;
          if (v < m) m = v;
        }
        return m;
      };
    case 'max':
      return (b) => {
        let m = toNum(args[0](b));
        for (let i = 1; i < args.length; i++) {
          const v = toNum(args[i](b));
          if (Number.isNaN(v)) return NaN;
          if (v > m) m = v;
        }
        return m;
      };
    case 'sum':
      return (b) => {
        let total = 0;
        for (let i = 0; i < args.length; i++) {
          total += toNum(args[i](b));
        }
        return total;
      };
    case 'avg':
      return (b) => {
        let total = 0;
        for (let i = 0; i < args.length; i++) {
          total += toNum(args[i](b));
        }
        return total / args.length;
      };
    case 'abs': {
      const a0 = args[0];
      return (b) => Math.abs(toNum(a0(b)));
    }
    case 'round': {
      const a0 = args[0];
      if (args.length === 1) {
        return (b) => Math.round(toNum(a0(b)));
      }
      const a1 = args[1];
      return (b) => {
        const digits = Math.max(0, Math.min(8, Math.floor(toNum(a1(b)))));
        const factor = Math.pow(10, digits);
        return Math.round(toNum(a0(b)) * factor) / factor;
      };
    }
    case 'floor': {
      const a0 = args[0];
      return (b) => Math.floor(toNum(a0(b)));
    }
    case 'ceil': {
      const a0 = args[0];
      return (b) => Math.ceil(toNum(a0(b)));
    }
    case 'clamp': {
      const a0 = args[0];
      const a1 = args[1];
      const a2 = args[2];
      return (b) => {
        const x = toNum(a0(b));
        const lo = toNum(a1(b));
        const hi = toNum(a2(b));
        return Math.min(Math.max(x, lo), hi);
      };
    }
    case 'if': {
      const cond = args[0];
      const thenExpr = args[1];
      const elseExpr = args[2];
      return (b) => (isTruthy(cond(b)) ? thenExpr(b) : elseExpr(b));
    }
    default:
      return () => NaN;
  }
}

export function compileBuildQuery(rawText) {
  const source = typeof rawText === 'string' ? rawText : '';
  const trimmed = source.trim();
  if (!trimmed) {
    return {
      isEmpty: true,
      ok: true,
      error: null,
      errorCol: null,
      hasPredicate: false,
      hasSort: false,
      limit: null,
      predicateFn: null,
      sortComparator: null,
    };
  }

  try {
    const tokens = tokenize(source);
    const parser = new Parser(tokens);
    const compiled = parser.parseProgram();
    return {
      isEmpty: false,
      ok: true,
      error: null,
      errorCol: null,
      hasPredicate: compiled.predicateFn !== null,
      hasSort: compiled.sortComparator !== null,
      limit: compiled.limit,
      predicateFn: compiled.predicateFn,
      sortComparator: compiled.sortComparator,
    };
  } catch (err) {
    if (err instanceof QueryParseError) {
      return {
        isEmpty: false,
        ok: false,
        error: err.message,
        errorCol: err.col,
        hasPredicate: false,
        hasSort: false,
        limit: null,
        predicateFn: null,
        sortComparator: null,
      };
    }
    return {
      isEmpty: false,
      ok: false,
      error: 'Unable to parse query expression',
      errorCol: 1,
      hasPredicate: false,
      hasSort: false,
      limit: null,
      predicateFn: null,
      sortComparator: null,
    };
  }
}

export const EXPERT_QUERY_EXAMPLES = [
  {
    label: 'High Top + Stroke',
    query: 'top >= 8 and stroke >= 9 order by serve + stroke desc',
  },
  {
    label: 'Balanced ≥ 8 All Stats',
    query: 'min(top, slice, angle, placement, serve, stroke, volley, speed, dash, reaction, stop) >= 8',
  },
  {
    label: 'Speed & Power Focus',
    query: 'power_sum >= 24 and speed_sum >= 32 sort power_sum + speed_sum desc limit 15',
  },
  {
    label: 'Large / Silver Top 10',
    query: 'racket in (large, silver) and stop >= 8 order by total desc limit 10',
  },
  {
    label: 'Earlier Level Gems',
    query: 'level <= 98 and nontrivial order by level asc, total desc limit 12',
  },
];
