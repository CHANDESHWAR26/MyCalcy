/**
 * app.js — connects the calculation engine (calculator.js) to the web page.
 *
 * Responsibilities:
 *   1. Keep track of what the user has typed (the "expression")
 *   2. Stop invalid input before it happens (e.g. "5++", "1.2.3")
 *   3. Show the expression, a live preview and the final result
 *   4. Handle button clicks AND keyboard presses
 *   5. Save / show / clear the calculation history
 */
(() => {
  "use strict";

  // ---------- Settings ----------
  const MAX_LENGTH = 60;          // longest expression allowed
  const MAX_HISTORY = 20;         // how many past calculations we keep
  const STORAGE_KEY = "mycalcy-history";

  // ---------- Page elements ----------
  const app = document.getElementById("app");
  const primary = document.getElementById("primary");
  const secondary = document.getElementById("secondary");
  const keypad = document.getElementById("keypad");
  const historyToggle = document.getElementById("historyToggle");
  const historyList = document.getElementById("historyList");
  const historyEmpty = document.getElementById("historyEmpty");
  const clearHistoryBtn = document.getElementById("clearHistory");

  // ---------- State (the data that changes) ----------
  // The expression is stored with plain symbols: + - * / ( ) %
  // We convert to ×, ÷, − only when showing it on screen.
  let expression = "";
  let justEvaluated = false;      // true right after pressing "="
  let errorShown = false;         // true while an error message is on screen
  let history = loadHistory();

  // ---------- Small helper checks on the expression ----------
  const lastChar = () => expression.slice(-1);
  const isDigit = (ch) => /[0-9]/.test(ch);
  const isOperator = (ch) => "+-*/".includes(ch);
  const endsWithValue = () => isDigit(lastChar()) || lastChar() === ")" || lastChar() === "%" || lastChar() === ".";
  const openBrackets = () => (expression.match(/\(/g) || []).length - (expression.match(/\)/g) || []).length;

  // Turn "2*3/4-1" into "2×3÷4−1" for display
  const prettify = (text) => text.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");

  // ---------- Input actions ----------
  function startFreshIfNeeded() {
    // After "=" or an error, typing a new number starts a new calculation
    if (justEvaluated || errorShown) {
      expression = "";
      justEvaluated = false;
      errorShown = false;
    }
  }

  function inputDigit(digit) {
    startFreshIfNeeded();
    if (expression.length >= MAX_LENGTH) return;

    if (lastChar() === ")" || lastChar() === "%") expression += "*"; // (2)3 -> (2)*3
    if (/(^|[^0-9.])0$/.test(expression)) {
      expression = expression.slice(0, -1);                          // 05 -> 5
    }
    expression += digit;
  }

  function inputDecimal() {
    startFreshIfNeeded();
    if (expression.length >= MAX_LENGTH - 1) return;

    const currentNumber = /[0-9.]*$/.exec(expression)[0];
    if (currentNumber.includes(".")) return;                         // only one "." per number

    if (lastChar() === ")" || lastChar() === "%") expression += "*";
    expression += isDigit(lastChar()) ? "." : "0.";                  // "." alone becomes "0."
  }

  function inputOperator(op) {
    if (errorShown) return;
    justEvaluated = false;                                           // keep using the last result
    if (expression.length >= MAX_LENGTH) return;

    // Nothing typed yet, or right after "(": only a minus sign (negative number) is allowed
    if (expression === "" || lastChar() === "(") {
      if (op === "-") expression += op;
      return;
    }

    if (isOperator(lastChar())) {
      // Allow a negative number after * or /  (e.g. 5*-2)
      if (op === "-" && "*/".includes(lastChar())) {
        expression += op;
        return;
      }
      // Otherwise the new operator REPLACES the old one(s): 5+ then * -> 5*
      expression = expression.replace(/[+\-*/]+$/, "");
      if (expression === "" || lastChar() === "(") {
        if (op === "-") expression += op;
        return;
      }
    }
    expression += op;
  }

  function inputPercent() {
    if (errorShown) return;
    justEvaluated = false;
    if (expression.length >= MAX_LENGTH) return;
    if (endsWithValue() && lastChar() !== ".") expression += "%";
  }

  function inputBracket(bracket) {
    startFreshIfNeeded();
    if (expression.length >= MAX_LENGTH) return;

    if (bracket === "(") {
      if (endsWithValue()) expression += "*";                        // 2( -> 2*(
      expression += "(";
    } else if (openBrackets() > 0 && endsWithValue()) {
      expression += ")";
    }
  }

  function deleteLast() {
    if (errorShown) return clearAll();
    justEvaluated = false;
    expression = expression.slice(0, -1);
  }

  function clearAll() {
    expression = "";
    justEvaluated = false;
    errorShown = false;
    secondary.textContent = "";
  }

  function equals() {
    if (errorShown || expression === "" || justEvaluated) return;

    try {
      const value = Calculator.evaluate(expression);
      const result = Calculator.formatNumber(value);

      addToHistory(expression, result);
      secondary.textContent = prettify(expression) + " =";
      expression = result;           // result can be used in the next calculation
      justEvaluated = true;
    } catch (error) {
      showError(error.message);
    }
  }

  function showError(message) {
    errorShown = true;
    justEvaluated = false;
    expression = "";
    primary.textContent = message;
    primary.classList.add("is-error");
    secondary.textContent = "";
    fitText();
  }

  // ---------- Updating the screen ----------
  function render() {
    if (!errorShown) {
      primary.classList.remove("is-error");
      primary.textContent = expression === "" ? "0" : prettify(expression);

      // Live preview: show the answer in small text while the user is typing
      if (!justEvaluated) secondary.textContent = getPreview();
    }
    fitText();
  }

  function getPreview() {
    // Only preview when there is something to calculate (an operator or %)
    if (!/[+\-*/%]/.test(expression.replace(/^-/, ""))) return "";
    try {
      return "= " + Calculator.formatNumber(Calculator.evaluate(expression));
    } catch {
      return "";                     // incomplete expression, e.g. "5+" — just show nothing
    }
  }

  // Make long numbers smaller so they always fit on the screen
  function fitText() {
    let size = 44;
    primary.style.fontSize = size + "px";
    while (primary.scrollWidth > primary.clientWidth && size > 16) {
      size -= 2;
      primary.style.fontSize = size + "px";
    }
  }

  // ---------- History ----------
  function loadHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];                     // storage blocked or corrupted — start empty
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      /* storage unavailable — history simply won't survive a refresh */
    }
  }

  function addToHistory(expr, result) {
    history.unshift({ expr, result });        // newest first
    history = history.slice(0, MAX_HISTORY);
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = "";
    historyEmpty.hidden = history.length > 0;
    clearHistoryBtn.disabled = history.length === 0;

    history.forEach((item) => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history__item";
      button.title = "Click to use this result";
      button.dataset.result = item.result;

      const exprLine = document.createElement("span");
      exprLine.className = "history__expr";
      exprLine.textContent = prettify(item.expr) + " =";   // textContent keeps this safe from HTML injection

      const resultLine = document.createElement("span");
      resultLine.className = "history__result";
      resultLine.textContent = item.result;

      button.append(exprLine, resultLine);
      li.appendChild(button);
      historyList.appendChild(li);
    });
  }

  function setHistoryOpen(open) {
    app.classList.toggle("history-open", open);
    historyToggle.setAttribute("aria-expanded", String(open));
  }

  // ---------- Events ----------
  function handleKey(type, value) {
    switch (type) {
      case "digit":    inputDigit(value); break;
      case "decimal":  inputDecimal(); break;
      case "operator": inputOperator(value); break;
      case "percent":  inputPercent(); break;
      case "bracket":  inputBracket(value); break;
      case "delete":   deleteLast(); break;
      case "clear":    clearAll(); break;
      case "equals":   equals(); break;
    }
    render();
  }

  // Mouse / touch: one listener for the whole keypad
  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) handleKey(button.dataset.type, button.dataset.value);
  });

  // Physical keyboard
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;   // don't block Ctrl+C, etc.

    let key = event.key;
    if (key === "=") key = "Enter";
    if (key === "Delete") key = "Escape";
    if (key === "x" || key === "X") key = "*";
    if (key === "Enter" && document.activeElement && document.activeElement.closest("#keypad")) {
      // Prevent Enter from "clicking" the focused button a second time
      event.preventDefault();
    }

    const button = keypad.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (!button) return;

    event.preventDefault();
    handleKey(button.dataset.type, button.dataset.value);

    // Little "pressed" animation so the user sees which key was used
    button.classList.add("is-pressed");
    setTimeout(() => button.classList.remove("is-pressed"), 120);
  });

  // History: click an entry to reuse its result
  historyList.addEventListener("click", (event) => {
    const item = event.target.closest(".history__item");
    if (!item) return;
    errorShown = false;
    expression = item.dataset.result;
    justEvaluated = true;
    secondary.textContent = "";
    render();
  });

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    saveHistory();
    renderHistory();
  });

  historyToggle.addEventListener("click", () => {
    setHistoryOpen(!app.classList.contains("history-open"));
  });

  window.addEventListener("resize", fitText);

  // ---------- Start ----------
  setHistoryOpen(window.matchMedia("(min-width: 760px)").matches); // open by default on big screens
  renderHistory();
  render();
})();
