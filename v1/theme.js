import { css } from './lit-all.min.js'

// Colours have no specificity, so a presentation can override any of them in its own :root.
const theme = css`
    :where(:root) {
        --fc-background: #faf8f3;
        --fc-surface: #ffffff;
        --fc-text: #1c2430;
        --fc-muted: #5b6573;
        --fc-accent: #2457d6;
        --fc-line: #e2ded3;
        --fc-code: #f0ede4;
        --fc-good: #2e7d4f;
        --fc-bad: #c0392b;
        --fc-warning: #b7791f;
    }

    :where(:root[data-theme='night']) {
        color-scheme: dark;
        --fc-background: #15181e;
        --fc-surface: #1d222b;
        --fc-text: #e8eaee;
        --fc-muted: #9aa3b2;
        --fc-accent: #7aa2ff;
        --fc-line: #2c333f;
        --fc-code: #222834;
        --fc-good: #5fc98a;
        --fc-bad: #ff7b6b;
        --fc-warning: #e6b450;
    }

    :root {
        font-size: clamp(16px, min(1.6vw, 2.8vh), 34px);
    }

    /* The keys still move a locked deck, the wheel and the scrollbar do not. */
    :root:has(fc-deck[locked]) {
        overflow: hidden;
    }

    body {
        margin: 0;
        color: var(--fc-text);
        background: var(--fc-background);
        font: 1rem/1.5 system-ui, sans-serif;
    }

    h1,
    h2,
    h3 {
        margin: 0;
        line-height: 1.15;
        text-wrap: balance;
    }

    h1 {
        font-size: 3.2rem;
    }

    h2 {
        font-size: 2.1rem;
    }

    h3 {
        font-size: 1.25rem;
    }

    p,
    ul,
    ol,
    pre,
    table,
    blockquote {
        margin: 0;
    }

    ul,
    ol {
        padding-left: 1.3em;
    }

    li + li {
        margin-top: 0.35em;
    }

    li::marker,
    a {
        color: var(--fc-accent);
    }

    blockquote {
        padding-left: 1em;
        border-left: 0.25rem solid var(--fc-accent);
        font-size: 1.3rem;
    }

    code {
        padding: 0.1em 0.3em;
        border-radius: 0.3em;
        background: var(--fc-code);
        font-family: ui-monospace, 'JetBrains Mono', Menlo, monospace;
        font-size: 0.9em;
    }

    pre {
        padding: 1em 1.2em;
        overflow-x: auto;
        border-radius: 0.6rem;
        background: var(--fc-code);
        font-size: 0.85rem;
    }

    pre code {
        padding: 0;
        background: none;
        font-size: inherit;
    }

    table {
        border-collapse: collapse;
    }

    th,
    td {
        padding: 0.5em 1em 0.5em 0;
        border-bottom: 1px solid var(--fc-line);
        text-align: left;
        vertical-align: top;
    }

    .lead {
        color: var(--fc-muted);
        font-size: 1.35rem;
    }

    .muted {
        color: var(--fc-muted);
    }

    /* It sits right above its heading, closer than the gap of the slide. */
    .eyebrow {
        margin-bottom: -0.7rem;
        color: var(--fc-accent);
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
    }

    [step] {
        transition: opacity 250ms;
    }

    [step]:not([shown]) {
        visibility: hidden;
        opacity: 0;
    }

    @media print {
        [step]:not([shown]) {
            visibility: visible;
            opacity: 1;
        }
    }
`

document.adoptedStyleSheets = [...document.adoptedStyleSheets, theme.styleSheet]
