import { LitElement, html, css } from './lit-all.min.js'

class FcSlide extends LitElement {
    static styles = css`
        :host {
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-height: 100dvh;
            padding: 3rem max(2rem, (100% - 48rem) / 2);
        }

        /* The gap belongs to the slide, so the content needs no margins of its own. */
        div {
            display: flex;
            flex-direction: column;
            gap: 1.2rem;
        }

        :host(:not(:first-of-type)) {
            border-top: 1px solid var(--fc-line);
        }

        :host([center]) {
            align-items: center;
            text-align: center;
        }

        @media print {
            :host {
                min-height: auto;
                break-inside: avoid;
            }
        }
    `

    render() {
        return html`<div><slot></slot></div>`
    }
}

customElements.define('fc-slide', FcSlide)
