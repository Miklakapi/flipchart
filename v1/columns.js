import { LitElement, html, css } from './lit-all.min.js'

class FcColumns extends LitElement {
    static styles = css`
        :host {
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: minmax(0, 1fr);
            gap: 1rem;
        }

        :host([wrap]) {
            grid-auto-flow: row;
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        @media (max-width: 700px) {
            :host {
                grid-auto-flow: row;
                grid-template-columns: minmax(0, 1fr);
            }
        }
    `

    render() {
        return html`<slot></slot>`
    }
}

customElements.define('fc-columns', FcColumns)
