import { LitElement, html, css } from './lit-all.min.js'

// Drops the blank lines around the code and the indentation the HTML around it gave it.
function dedent(text) {
    const lines = text.replace(/^\s*\n|\n\s*$/g, '').split('\n')
    const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)))

    return lines.map((line) => line.slice(indent)).join('\n')
}

class FcCode extends LitElement {
    static properties = {
        heading: {},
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

        pre {
            margin: 0;
            padding: 1rem 1.1rem;
            overflow-x: auto;
            font: inherit;
            font-size: 0.85rem;
        }
    `

    connectedCallback() {
        super.connectedCallback()
        this.code = dedent(this.textContent)
    }

    render() {
        return html`
            ${this.heading ? html`<header><i></i><i></i><i></i><span>${this.heading}</span></header>` : ''}
            <pre>${this.code}</pre>
        `
    }
}

customElements.define('fc-code', FcCode)
