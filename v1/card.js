import { LitElement, html, css } from './lit-all.min.js'
import { tones } from './tones.js'

class FcCard extends LitElement {
    static properties = {
        heading: {},
    }

    static styles = [
        tones,
        css`
            :host {
                display: flex;
                flex-direction: column;
                gap: 0.7rem;
                padding: 1.1rem 1.3rem;
                border: 1px solid var(--fc-line);
                border-top: 0.25rem solid var(--tone);
                border-radius: 0.6rem;
                background: var(--fc-surface);
            }

            strong {
                color: var(--tone);
                font-size: 1.1rem;
            }
        `,
    ]

    render() {
        return html`
            ${this.heading ? html`<strong>${this.heading}</strong>` : ''}
            <slot></slot>
        `
    }
}

customElements.define('fc-card', FcCard)
