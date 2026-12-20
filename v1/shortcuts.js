import { html, css } from './lit-all.min.js'

const list = [
    ['Next step or slide', '↓ → Space'],
    ['Previous', '↑ ← Shift+Space'],
    ['Skip to the next or previous slide', 'Shift+→ Shift+←'],
    ['Chapters', 'M'],
    ['Light or dark', 'T'],
    ['This list', '?'],
    ['Close', 'Esc'],
]

export const shortcutsStyles = css`
    dl {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 0.5rem 1.2rem;
        margin: 0;
        font-size: 0.85rem;
    }

    dd {
        margin: 0;
        color: var(--fc-muted);
        text-align: right;
    }
`

export const shortcuts = html`<dl>${list.map(([action, keys]) => html`<dt>${action}</dt><dd>${keys}</dd>`)}</dl>`
