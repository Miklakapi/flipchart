import { html, css, nothing } from './lit-all.min.js'
import { FcDiagram, addStyles } from './diagram.js'

class FcFlow extends FcDiagram {
    // Every line is a chain of its own.
    parse(lines) {
        return lines.map((line) => {
            const stages = line.split('->').map((stage) => stage.trim())
            if (stages.includes('')) {
                throw new Error(`fc-flow: expected "First -> Second", got "${line}"`)
            }
            return stages
        })
    }

    draw(chains) {
        return chains.map(
            (stages) => html`
                <div>
                    ${stages.map(
                        (stage, index) => html`
                            <span step=${this.steps ? '' : nothing}>
                                ${index ? html`<i>→</i>` : ''}<b>${stage}</b>
                            </span>
                        `,
                    )}
                </div>
            `,
        )
    }
}

addStyles(css`
    fc-flow {
        display: flex;
        flex-direction: column;
        gap: 1.2rem;
    }

    fc-flow div {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
    }

    fc-flow span {
        display: flex;
        align-items: center;
        gap: 0.6rem;
    }

    fc-flow i {
        color: var(--fc-accent);
        font-style: normal;
        font-size: 1.3rem;
    }

    fc-flow b {
        padding: 0.5em 0.9em;
        border: 1px solid var(--fc-line);
        border-bottom: 0.2rem solid var(--fc-accent);
        border-radius: 0.5rem;
        background: var(--fc-surface);
        font-weight: 600;
    }
`)

customElements.define('fc-flow', FcFlow)
