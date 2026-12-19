import { LitElement, html } from './lit-all.min.js'

export const addStyles = (styles) => {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, styles.styleSheet]
}

// A diagram is written as text, one instruction per line. It renders in light DOM,
// so the deck finds its steps like any other.
export class FcDiagram extends LitElement {
    static properties = {
        steps: { type: Boolean },
    }

    createRenderRoot() {
        return this
    }

    connectedCallback() {
        if (this.lines === undefined) {
            this.lines = this.textContent
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
            this.textContent = ''
        }
        super.connectedCallback()
    }

    // A line nobody understands is shown on the slide, not silently dropped.
    render() {
        try {
            return this.draw(this.parse(this.lines))
        } catch (error) {
            return html`<fc-note tone="bad">${error.message}</fc-note>`
        }
    }
}
