# MyCalcy

A clean, responsive calculator built with plain **HTML, CSS and JavaScript** (no libraries or frameworks).

## Features

- Basic maths: add, subtract, multiply, divide, brackets and percent
- Follows correct order of operations (`2 + 3 × 4 = 14`)
- Phone-style percent (`200 + 10%` = `220`)
- Live preview of the answer while you type
- Calculation history (saved in the browser, click an entry to reuse it)
- Full keyboard support
- Input protection: no `5++`, no `1.2.3`, no `007`
- Friendly error messages (e.g. "Cannot divide by zero")
- Tidy results (`0.1 + 0.2` shows `0.3`)
- Clean, high-contrast design that is easy to read, responsive on phones and desktops, with accessibility labels

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `0-9` `.` | Numbers |
| `+` `-` `*` (or `x`) `/` | Operators |
| `(` `)` `%` | Brackets and percent |
| `Enter` or `=` | Calculate |
| `Backspace` | Delete last character |
| `Esc` or `Delete` | Clear all |

## How to run

No installation needed. Open `index.html` in any modern browser.

To run the engine tests (needs [Node.js](https://nodejs.org)):

```bash
node tests/calculator.test.js
```

## Project structure

```
MyCalcy/
├── index.html            # Page structure
├── css/style.css         # Styling and responsive layout
├── js/
│   ├── calculator.js     # Calculation engine (safe parser, no eval)
│   └── app.js            # Buttons, keyboard, display and history
└── tests/
    └── calculator.test.js
```

## How it works

1. `app.js` collects what the user types and validates each key press.
2. `calculator.js` splits the text into tokens and evaluates them with a small
   recursive-descent parser. `eval()` is deliberately **not** used because it can
   run arbitrary code.
3. The result is formatted, shown on screen and saved to history.

## Possible future improvements

- Light / dark theme switch
- Scientific mode (sin, cos, square root, powers)
- Copy result to clipboard
