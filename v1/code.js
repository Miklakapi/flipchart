import { LitElement, html, css } from './lit-all.min.js'
import { highlight } from './highlight.js'

// Drops the blank lines around the code and the indentation the HTML around it gave it.
function dedent(text) {
    const lines = text.replace(/^\s*\n|\n\s*$/g, '').split('\n')
    const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)))

    return lines.map((line) => line.slice(indent)).join('\n')
}

// "2" is the second line, "4-7" the fourth to the seventh.
const parseLines = (at) => {
    const [first, last = first] = at.split('-').map(Number)

    return { first, last }
}

const paint = ({ text, kind }) => (kind ? html`<span class=${kind}>${text}</span>` : text)

class FcCode extends LitElement {
    static properties = {
        heading: {},
        active: { state: true },
    }

    static styles = css`
        :host {
            display: block;
        }

        .box {
            overflow: hidden;
            border-radius: 0.6rem;
            background: var(--fc-code);
            font-family: ui-monospace, 'JetBrains Mono', Menlo, monospace;
        }

        header {
            display: flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.7rem 1.1rem;
            background: color-mix(in srgb, var(--fc-text) 7%, transparent);
            color: var(--fc-muted);
            font-size: 0.7rem;
        }

        i {
            width: 0.55rem;
            height: 0.55rem;
            border-radius: 50%;
            background: color-mix(in srgb, var(--fc-muted) 45%, transparent);
        }

        header span {
            margin-left: 0.6rem;
        }

        pre > span {
            display: block;
            margin: 0 -1.1rem;
            padding: 0 1.1rem;
            transition:
                opacity 250ms,
                background-color 250ms;
        }

        .dimmed {
            opacity: 0.35;
        }

        .lit {
            background: color-mix(in srgb, var(--fc-accent) 16%, transparent);
        }

        .comment {
            color: var(--fc-muted);
            font-style: italic;
        }

        .string {
            color: var(--fc-good);
        }

        .number {
            color: var(--fc-warning);
        }

        .keyword {
            color: var(--fc-accent);
        }

        .name {
            color: color-mix(in srgb, var(--fc-accent) 50%, var(--fc-bad));
        }

        pre {
            margin: 0;
            padding: 1rem 1.1rem;
            display: grid;
            grid-template-columns: minmax(max-content, 1fr);
            overflow-x: auto;
            font: inherit;
            font-size: 0.85rem;
        }

        /* The text stays at the bottom of the screen as long as the code goes on below it. */
        .notes {
            position: sticky;
            bottom: 2.5rem;
            display: grid;
            margin-top: 1rem;
        }

        .notes p {
            grid-area: 1 / 1;
            margin: 0;
            padding: 0.7rem 1.1rem;
            border: 1px solid var(--fc-line);
            border-radius: 0.6rem;
            background: var(--fc-surface);
            /* The notes lie on top of each other, a hidden one must not catch the mouse. */
            visibility: hidden;
            opacity: 0;
            transition:
                opacity 250ms,
                visibility 250ms;
        }

        .notes p.on {
            visibility: visible;
            opacity: 1;
        }

        .notes a {
            color: var(--fc-accent);
        }

        .notes code {
            padding: 0.1em 0.35em;
            border-radius: 0.3em;
            background: var(--fc-code);
            font-size: 0.9em;
        }
    `

    constructor() {
        super()
        this.active = -1
    }

    // Every <fc-line> is taken out of the code and gets an empty step in light DOM,
    // so the deck walks through them like through any other. The last one shown is the lit one.
    connectedCallback() {
        super.connectedCallback()
        if (this.lines !== undefined) {
            return
        }

        const notes = [...this.querySelectorAll('fc-line')]
        notes.forEach((note) => note.remove())

        this.lines = highlight(dedent(this.textContent), this.getAttribute('language'))
        this.groups = notes.map((note) => ({ ...parseLines(note.getAttribute('at')), text: [...note.childNodes] }))

        const markers = this.groups.map(() => document.createElement('i'))
        markers.forEach((marker) => marker.setAttribute('step', ''))
        this.append(...markers)

        const slide = this.closest('fc-slide') ?? this
        new MutationObserver(() => {
            this.active = this.movedOn(slide) ? -1 : markers.findLastIndex((marker) => marker.hasAttribute('shown'))
        }).observe(slide, { subtree: true, attributeFilter: ['shown'] })
    }

    updated(changed) {
        if (changed.has('active')) {
            this.showLit()
        }
    }

    // The deck does the scrolling, the text below needs room under the lit lines.
    showLit() {
        const lit = this.renderRoot.querySelectorAll('.lit')
        if (!lit.length) {
            return
        }

        const notes = this.renderRoot.querySelector('.notes')
        const room = notes.offsetHeight + parseFloat(getComputedStyle(notes).bottom)
        this.dispatchEvent(
            new CustomEvent('fc-show', { bubbles: true, detail: { first: lit[0], last: lit[lit.length - 1], room } }),
        )
    }

    // The code has been walked through once a step after it is shown, so it goes back to plain.
    movedOn(slide) {
        return [...slide.querySelectorAll('[step][shown]')].some(
            (step) => !this.contains(step) && this.compareDocumentPosition(step) & Node.DOCUMENT_POSITION_FOLLOWING,
        )
    }

    lineClass(number) {
        const group = this.groups[this.active]
        if (!group) {
            return ''
        }

        return number >= group.first && number <= group.last ? 'lit' : 'dimmed'
    }

    render() {
        return html`
            <div class="box">
                ${this.heading ? html`<header><i></i><i></i><i></i><span>${this.heading}</span></header>` : ''}
                <pre>${this.lines.map(
                    (tokens, index) => html`<span class=${this.lineClass(index + 1)}>${tokens.map(paint)}${'\n'}</span>`,
                )}</pre>
            </div>
            <div class="notes">
                ${this.groups.map((group, index) => html`<p class=${index === this.active ? 'on' : ''}>${group.text}</p>`)}
            </div>
        `
    }
}

customElements.define('fc-code', FcCode)
