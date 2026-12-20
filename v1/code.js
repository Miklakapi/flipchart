import { LitElement, html, css } from './lit-all.min.js'

// Drops the blank lines around the code and the indentation the HTML around it gave it.
function dedent(text) {
    const lines = text.replace(/^\s*\n|\n\s*$/g, '').split('\n')
    const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)))

    return lines.map((line) => line.slice(indent)).join('\n')
}

// "1 3-4" gives two groups: the first line, then the third and fourth.
const parseGroups = (highlight) =>
    highlight
        .split(/\s+/)
        .filter(Boolean)
        .map((group) => group.split('-').map(Number))
        .map(([first, last = first]) => ({ first, last }))

class FcCode extends LitElement {
    static properties = {
        heading: {},
        active: { state: true },
    }

    static styles = css`
        :host {
            display: block;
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

        span {
            margin-left: 0.6rem;
        }

        pre span {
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

        pre {
            margin: 0;
            padding: 1rem 1.1rem;
            overflow-x: auto;
            font: inherit;
            font-size: 0.85rem;
        }
    `

    constructor() {
        super()
        this.active = -1
    }

    // Every highlighted group gets an empty step in light DOM, so the deck walks
    // through them like through any other. The last one shown is the lit one.
    connectedCallback() {
        super.connectedCallback()
        if (this.lines !== undefined) {
            return
        }

        this.lines = dedent(this.textContent).split('\n')
        this.groups = parseGroups(this.getAttribute('highlight') ?? '')

        const markers = this.groups.map(() => document.createElement('i'))
        markers.forEach((marker) => marker.setAttribute('step', ''))
        this.append(...markers)

        const slide = this.closest('fc-slide') ?? this
        new MutationObserver(() => {
            this.active = this.movedOn(slide) ? -1 : markers.findLastIndex((marker) => marker.hasAttribute('shown'))
        }).observe(slide, { subtree: true, attributeFilter: ['shown'] })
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
            ${this.heading ? html`<header><i></i><i></i><i></i><span>${this.heading}</span></header>` : ''}
            <pre>${this.lines.map((line, index) => html`<span class=${this.lineClass(index + 1)}>${line + '\n'}</span>`)}</pre>
        `
    }
}

customElements.define('fc-code', FcCode)
