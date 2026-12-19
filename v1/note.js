import { LitElement, html, css } from './lit-all.min.js'
import { tones } from './tones.js'

class FcNote extends LitElement {
    static styles = [
        tones,
        css`
            :host {
                display: block;
                padding: 0.8rem 1.2rem;
                border-left: 0.3rem solid var(--tone);
                border-radius: 0 0.6rem 0.6rem 0;
                background: color-mix(in srgb, var(--tone) 12%, transparent);
            }
        `,
    ]

    render() {
        return html`<slot></slot>`
    }
}

customElements.define('fc-note', FcNote)
