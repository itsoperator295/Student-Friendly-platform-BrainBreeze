export type AngleMode = 'DEG' | 'RAD';

type Token =
  | { type: 'number'; value: number }
  | { type: 'const'; name: 'pi' | 'e' }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { type: 'unary'; op: 'u-' | 'u+' }
  | { type: 'postfix'; op: '!' | '%' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'cbrt',
  'log',
  'ln',
  'abs',
  'exp',
]);

function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return n;
  if (Math.abs(n) < 1e-12) return 0;
  return Number(n.toPrecision(12));
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new Error('Value too large');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function tokenize(raw: string, ansValue: number): Token[] {
  const expr = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '');

  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Number (including decimal & scientific notation like 1e-5)
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let seenDot = false;
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        if (expr[i] === '.') {
          if (seenDot) throw new Error('Invalid decimal number');
          seenDot = true;
        }
        numStr += expr[i];
        i++;
      }
      if (numStr === '.') throw new Error('Invalid number');
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error('Invalid number');
      tokens.push({ type: 'number', value: val });
      continue;
    }

    // Identifiers (functions, pi, e, Ans)
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      let name = '';
      while (
        i < expr.length &&
        ((expr[i] >= 'a' && expr[i] <= 'z') || (expr[i] >= 'A' && expr[i] <= 'Z'))
      ) {
        name += expr[i];
        i++;
      }
      const lower = name.toLowerCase();
      if (lower === 'pi') {
        tokens.push({ type: 'const', name: 'pi' });
      } else if (lower === 'e') {
        tokens.push({ type: 'const', name: 'e' });
      } else if (lower === 'ans') {
        tokens.push({ type: 'number', value: ansValue });
      } else if (FUNCTIONS.has(lower)) {
        tokens.push({ type: 'ident', name: lower });
      } else {
        throw new Error(`Unknown symbol: ${name}`);
      }
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === '!' || ch === '%') {
      tokens.push({ type: 'postfix', op: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      const prev = tokens[tokens.length - 1];
      const expectsValue =
        !prev ||
        prev.type === 'lparen' ||
        prev.type === 'op' ||
        prev.type === 'unary' ||
        prev.type === 'ident';
      if ((ch === '-' || ch === '+') && expectsValue) {
        tokens.push({ type: 'unary', op: ch === '-' ? 'u-' : 'u+' });
      } else {
        tokens.push({ type: 'op', op: ch });
      }
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  // Insert implicit multiplication where appropriate:
  // e.g. 2pi, 2(3), (2)(3), (2)sin(30), 5!2, 50%2
  const withImplicit: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = withImplicit[withImplicit.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'const' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix';
      const currStartsValue =
        curr.type === 'number' ||
        curr.type === 'const' ||
        curr.type === 'ident' ||
        curr.type === 'lparen';
      if (prevEndsValue && currStartsValue) {
        withImplicit.push({ type: 'op', op: '*' });
      }
    }
    withImplicit.push(curr);
  }

  return withImplicit;
}

function precedence(t: Token): number {
  if (t.type === 'op') {
    if (t.op === '+' || t.op === '-') return 1;
    if (t.op === '*' || t.op === '/') return 2;
    if (t.op === '^') return 4;
  }
  if (t.type === 'unary') return 3;
  if (t.type === 'postfix') return 5;
  return 0;
}

function isRightAssociative(t: Token): boolean {
  return (t.type === 'op' && t.op === '^') || t.type === 'unary';
}

function toRpn(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const stack: Token[] = [];

  for (const token of tokens) {
    if (token.type === 'number' || token.type === 'const') {
      output.push(token);
    } else if (token.type === 'ident') {
      stack.push(token);
    } else if (token.type === 'postfix') {
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.type === 'postfix' && precedence(top) >= precedence(token)) {
          output.push(stack.pop()!);
        } else {
          break;
        }
      }
      output.push(token);
    } else if (token.type === 'op' || token.type === 'unary') {
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (
          top.type !== 'lparen' &&
          (top.type === 'ident' ||
            (!isRightAssociative(token) && precedence(token) <= precedence(top)) ||
            (isRightAssociative(token) && precedence(token) < precedence(top)))
        ) {
          output.push(stack.pop()!);
        } else {
          break;
        }
      }
      stack.push(token);
    } else if (token.type === 'lparen') {
      stack.push(token);
    } else if (token.type === 'rparen') {
      let foundLparen = false;
      while (stack.length > 0) {
        const top = stack.pop()!;
        if (top.type === 'lparen') {
          foundLparen = true;
          break;
        }
        output.push(top);
      }
      if (!foundLparen) {
        throw new Error('Mismatched parentheses');
      }
      if (stack.length > 0 && stack[stack.length - 1].type === 'ident') {
        output.push(stack.pop()!);
      }
    }
  }

  while (stack.length > 0) {
    const top = stack.pop()!;
    if (top.type === 'lparen' || top.type === 'rparen') {
      throw new Error('Mismatched parentheses');
    }
    output.push(top);
  }

  return output;
}

export function evaluateScientificExpression(
  expression: string,
  angleMode: AngleMode,
  ansValue = 0,
): number {
  if (!expression.trim()) {
    return 0;
  }

  const tokens = tokenize(expression, ansValue);
  if (tokens.length === 0) return 0;

  const rpn = toRpn(tokens);
  const stack: number[] = [];

  const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

  for (const token of rpn) {
    if (token.type === 'number') {
      stack.push(token.value);
    } else if (token.type === 'const') {
      stack.push(token.name === 'pi' ? Math.PI : Math.E);
    } else if (token.type === 'unary') {
      if (stack.length < 1) throw new Error('Invalid expression');
      const a = stack.pop()!;
      stack.push(token.op === 'u-' ? -a : a);
    } else if (token.type === 'postfix') {
      if (stack.length < 1) throw new Error('Invalid expression');
      const a = stack.pop()!;
      stack.push(token.op === '!' ? factorial(a) : a / 100);
    } else if (token.type === 'op') {
      if (stack.length < 2) throw new Error('Invalid expression');
      const b = stack.pop()!;
      const a = stack.pop()!;
      if (token.op === '+') stack.push(a + b);
      else if (token.op === '-') stack.push(a - b);
      else if (token.op === '*') stack.push(a * b);
      else if (token.op === '/') {
        if (b === 0) throw new Error('Cannot divide by zero');
        stack.push(a / b);
      } else if (token.op === '^') {
        const res = Math.pow(a, b);
        if (!Number.isFinite(res)) throw new Error('Math domain error');
        stack.push(res);
      }
    } else if (token.type === 'ident') {
      if (stack.length < 1) throw new Error(`Missing argument for ${token.name}`);
      const a = stack.pop()!;
      let res = 0;
      switch (token.name) {
        case 'sin':
          res = Math.sin(toRad(a));
          break;
        case 'cos':
          res = Math.cos(toRad(a));
          break;
        case 'tan': {
          const rad = toRad(a);
          if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error('Undefined tan value');
          res = Math.tan(rad);
          break;
        }
        case 'asin':
          if (a < -1 || a > 1) throw new Error('asin domain is [-1, 1]');
          res = fromRad(Math.asin(a));
          break;
        case 'acos':
          if (a < -1 || a > 1) throw new Error('acos domain is [-1, 1]');
          res = fromRad(Math.acos(a));
          break;
        case 'atan':
          res = fromRad(Math.atan(a));
          break;
        case 'sqrt':
          if (a < 0) throw new Error('Cannot take sqrt of negative number');
          res = Math.sqrt(a);
          break;
        case 'cbrt':
          res = Math.cbrt(a);
          break;
        case 'log':
          if (a <= 0) throw new Error('log requires a positive number');
          res = Math.log10(a);
          break;
        case 'ln':
          if (a <= 0) throw new Error('ln requires a positive number');
          res = Math.log(a);
          break;
        case 'abs':
          res = Math.abs(a);
          break;
        case 'exp':
          res = Math.exp(a);
          break;
        default:
          throw new Error(`Unknown function: ${token.name}`);
      }
      if (!Number.isFinite(res)) throw new Error('Math overflow');
      stack.push(res);
    }
  }

  if (stack.length !== 1) {
    throw new Error('Incomplete expression');
  }

  return cleanFloat(stack[0]);
}

export function formatCalculatorNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-8)) {
    return n.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(cleanFloat(n));
}
