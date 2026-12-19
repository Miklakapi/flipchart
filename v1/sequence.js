import { html, css, nothing } from './lit-all.min.js'
import { FcDiagram, addStyles } from './diagram.js'

const message = /^(.+?)\s*(-->|->)\s*(.+?)\s*:\s*(.+)$/

class FcSequence extends FcDiagram {
    parse(lines) {
        const messages = lines.map((line) => {
            const [, from, arrow, to, text] = line.match(message) ?? []
            if (!from) {
                throw new Error(`fc-sequence: expected "From -> To: message", got "${line}"`)
            }
            return { from, to, text, reply: arrow === '-->' }
        })
        const actors = [...new Set(messages.flatMap(({ from, to }) => [from, to]))]

        return { actors, messages }
    }

    draw({ actors, messages }) {
        return html`
            <div class="actors" style="--actors: ${actors.length}">
                ${actors.map((actor) => html`<strong>${actor}</strong>`)}
            </div>
            <div class="messages" style="--actors: ${actors.length}">
                ${actors.map((_, index) => html`<i style="left: ${((index + 0.5) * 100) / actors.length}%"></i>`)}
                ${messages.map((entry) => this.drawMessage(entry, actors))}
            </div>
        `
    }

    drawMessage({ from, to, text, reply }, actors) {
        const [start, end] = [actors.indexOf(from), actors.indexOf(to)]
        const span = Math.abs(end - start) + 1
        const kind = start === end ? 'self' : end > start ? 'right' : 'left'

        return html`
            <div
                class="${kind} ${reply ? 'reply' : ''}"
                style="grid-column: ${Math.min(start, end) + 1} / span ${span}; --inset: ${50 / span}%"
                step=${this.steps ? '' : nothing}
            >
                <span>${kind === 'self' ? '↻ ' : ''}${text}</span>
            </div>
        `
    }
}

addStyles(css`
    fc-sequence {
        display: block;
    }

    fc-sequence .actors,
    fc-sequence .messages {
        display: grid;
        grid-template-columns: repeat(var(--actors), minmax(0, 1fr));
    }

    fc-sequence strong {
        justify-self: center;
        padding: 0.3em 0.9em;
        border: 1px solid var(--fc-line);
        border-radius: 0.5rem;
        background: var(--fc-surface);
        text-align: center;
    }

    fc-sequence .messages {
        position: relative;
        row-gap: 0.7rem;
        padding: 0.8rem 0;
    }

    fc-sequence i {
        position: absolute;
        top: 0;
        bottom: 0;
        border-left: 2px dashed var(--fc-line);
    }

    fc-sequence .messages > div {
        position: relative;
        margin: 0 var(--inset);
        font-size: 0.8rem;
        line-height: 1.3;
        text-align: center;
    }

    fc-sequence span {
        display: block;
        padding: 0 0.8em 0.2em;
    }

    fc-sequence .right,
    fc-sequence .left {
        border-bottom: 2px solid var(--fc-accent);
    }

    fc-sequence .reply {
        border-bottom-style: dashed;
    }

    fc-sequence .right::after,
    fc-sequence .left::after {
        content: '';
        position: absolute;
        bottom: -0.35rem;
        border-block: 0.3rem solid transparent;
    }

    fc-sequence .right::after {
        right: 0;
        border-left: 0.55rem solid var(--fc-accent);
    }

    fc-sequence .left::after {
        left: 0;
        border-right: 0.55rem solid var(--fc-accent);
    }

    /* A message to oneself starts at its own lifeline. */
    fc-sequence .messages > .self {
        margin: 0 0 0 50%;
        text-align: left;
        white-space: nowrap;
    }
`)

customElements.define('fc-sequence', FcSequence)
