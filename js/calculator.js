/**
 * calculator.js — the calculation "engine".
 *
 * This file knows NOTHING about the web page (no buttons, no display).
 * It only takes a text expression such as "2+3*(4-1)" and returns the answer.
 *
 * Why not use eval()?
 *   eval() runs any JavaScript it receives, which is a security risk and is
 *   considered bad practice. Instead we read the expression ourselves with a
 *   small "recursive descent parser". It follows the normal maths rules:
 *     1. Brackets first
 *     2. Then * and /
 *     3. Then + and -
 *
 * Grammar (how an expression is built):
 *     expression = term   { ("+" | "-") term }
 *     term       = factor { ("*" | "/") factor }
 *     factor     = ("-" | "+") factor
 *                | ( number | "(" expression ")" ) { "%" }
 */
const Calculator = (() => {
  "use strict";

  // ---------- Step 1: Tokenizer — split the text into small pieces ----------
  // Example: "2+3" -> [ {type:"number", value:2}, {type:"op", value:"+"}, ... ]
  function tokenize(text) {
    const tokens = [];
    let i = 0;

    while (i < text.length) {
      const ch = text[i];

      if (ch === " ") {
        i++;
      } else if (/[0-9.]/.test(ch)) {
        // Read a whole number such as 12.5 (or 1e+21 for very large results)
        const match = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(text.slice(i));
        if (!match) throw new Error("Invalid expression");
        tokens.push({ type: "number", value: parseFloat(match[0]) });
        i += match[0].length;
      } else if ("+-*/".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i++;
      } else if (ch === "(" || ch === ")" || ch === "%") {
        tokens.push({ type: ch, value: ch });
        i++;
      } else {
        throw new Error("Invalid expression");
      }
    }
    return tokens;
  }

  // ---------- Step 2: Parser — work out the answer following maths rules ----------
  function evaluate(expression) {
    // Close any brackets the user forgot to close:  "(2+3" -> "(2+3)"
    const open = (expression.match(/\(/g) || []).length;
    const close = (expression.match(/\)/g) || []).length;
    expression += ")".repeat(Math.max(0, open - close));

    const tokens = tokenize(expression);
    let pos = 0; // which token we are looking at

    const peek = () => tokens[pos];
    const isOp = (...ops) => peek() && peek().type === "op" && ops.includes(peek().value);

    // factor: a number, a bracketed expression, or a sign in front of one
    function parseFactor() {
      const token = peek();
      if (!token) throw new Error("Invalid expression");

      // Unary minus / plus:  -5  or  +5
      if (isOp("-", "+")) {
        pos++;
        const inner = parseFactor();
        return { value: token.value === "-" ? -inner.value : inner.value, percent: false };
      }

      let value;
      if (token.type === "number") {
        pos++;
        value = token.value;
      } else if (token.type === "(") {
        pos++;
        value = parseExpression().value;
        if (!peek() || peek().type !== ")") throw new Error("Invalid expression");
        pos++;
      } else {
        throw new Error("Invalid expression");
      }

      // Percent sign(s) after the value:  50%  ->  0.5
      let percent = false;
      while (peek() && peek().type === "%") {
        pos++;
        value /= 100;
        percent = true;
      }
      return { value, percent };
    }

    // term: factors joined by * or /
    function parseTerm() {
      let left = parseFactor();
      while (isOp("*", "/")) {
        const op = peek().value;
        pos++;
        const right = parseFactor();

        if (op === "/" && right.value === 0) throw new Error("Cannot divide by zero");
        left = { value: op === "*" ? left.value * right.value : left.value / right.value, percent: false };
      }
      return left;
    }

    // expression: terms joined by + or -
    function parseExpression() {
      let left = parseTerm();
      while (isOp("+", "-")) {
        const op = peek().value;
        pos++;
        const right = parseTerm();

        // Phone-style percent: "200 + 10%" means 200 + (10% OF 200) = 220
        const amount = right.percent ? left.value * right.value : right.value;
        left = { value: op === "+" ? left.value + amount : left.value - amount, percent: false };
      }
      return left;
    }

    const result = parseExpression().value;
    if (pos < tokens.length) throw new Error("Invalid expression"); // leftover tokens
    if (!Number.isFinite(result)) throw new Error("Result is too large");
    return result;
  }

  // ---------- Step 3: Tidy the number for display ----------
  // Without this, 0.1 + 0.2 would show 0.30000000000000004
  function formatNumber(value) {
    return String(Number(value.toPrecision(12)));
  }

  return { evaluate, formatNumber };
})();

// Lets us test this file in Node.js (npm/node). Ignored in the browser.
if (typeof module !== "undefined" && module.exports) {
  module.exports = Calculator;
}
