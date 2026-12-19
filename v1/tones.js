import { css } from './lit-all.min.js'

export const tones = css`
    :host {
        --tone: var(--fc-accent);
    }

    :host([tone='good']) {
        --tone: var(--fc-good);
    }

    :host([tone='bad']) {
        --tone: var(--fc-bad);
    }

    :host([tone='warning']) {
        --tone: var(--fc-warning);
    }
`
