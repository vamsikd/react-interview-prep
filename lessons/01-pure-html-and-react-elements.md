---
title: React Without Any Bundler (Pure HTML & createElement)
subtitle: Booting React 19 from a plain HTML file with script tags, document.getElementById, createRoot, and React Elements
track: fundamentals
area: React Fundamentals
readMinutes: 5
relatedQuestions: 8, 28, 41
---

## 1. Starting From Zero: No Vite, No Webpack, No JSX

Before touching Vite, JSX, or npm, it is critical to see what React *actually* is under the hood: **two plain JavaScript libraries**:
1. **`react`** — creates lightweight JavaScript descriptions of UI called **React Elements** (`React.createElement`).
2. **`react-dom/client`** — takes those React Elements and paints/updates them inside a real browser DOM node (`createRoot`).

You can run React 19 in a single plain `index.html` file with zero build tools using native browser ES modules (`<script type="module">`):

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Zero-Build React 19</title>
  </head>
  <body>
    <!-- 1. The empty mount point inside the real HTML DOM -->
    <div id="root"></div>

    <!-- 2. Load React 19 & ReactDOM directly as ES modules (no Vite/bundler!) -->
    <script type="module">
      import React from 'https://esm.sh/react@19';
      import { createRoot } from 'https://esm.sh/react-dom@19/client';

      // 3. Describe a UI node using a plain React Element (just a JS object)
      const heading = React.createElement(
        'h1',
        { className: 'title' },
        'Hello World from Pure React 19!'
      );

      // 4. Grab the real DOM container by ID
      const container = document.getElementById('root');

      // 5. Hand that container to React 19's concurrent root and render
      const root = createRoot(container);
      root.render(heading);
    </script>
  </body>
</html>
```

---

## 2. What Is a React Element Under the Hood?

When you call `React.createElement('h1', { className: 'title' }, 'Hello World')`, React does **not** create a real DOM node yet. It returns a tiny, immutable JavaScript object:

```javascript
{
  type: 'h1',
  props: {
    className: 'title',
    children: 'Hello World from Pure React 19!'
  }
}
```

You can also wrap `React.createElement` calls inside a **Functional Component**—a plain function that returns React Elements:

```javascript
function App() {
  return React.createElement(
    'main',
    null,
    React.createElement('h1', null, 'Hello World'),
    React.createElement('p', null, 'Rendered with zero build tools.')
  );
}

// Pass the component function to createElement, then render it
root.render(React.createElement(App));
```

---

## 3. Why We Need the Next Step (The Problem)

Try building a real banking dashboard with nested `React.createElement('div', { className: 'card' }, React.createElement('header', null, ...))` calls—it becomes unreadable within 20 lines, and browsers cannot natively understand HTML-like syntax inside `.js`/`.ts` files.

**Next Lesson →** How **JSX** gives us readable HTML-like syntax, and how **Vite** compiles JSX right back into `jsx()` / `React.createElement()` calls for the browser.
