import { LitElement, html, css, nothing } from './lit-all.min.js'

export const chapterListStyles = css`
    ol {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        margin: 0;
        padding: 0;
        list-style: none;
        counter-reset: chapter;
    }

    ol button {
        width: 100%;
        padding: 0.5em 0.9em;
        border: 1px solid var(--fc-line);
        border-radius: 0.5rem;
        background: var(--fc-surface);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
    }

    ol button::before {
        counter-increment: chapter;
        content: counter(chapter);
        margin-right: 0.8em;
        color: var(--fc-accent);
        font-weight: 700;
    }

    ol button:hover,
    ol button[aria-current] {
        border-color: var(--fc-accent);
    }
`

// Without the blur the arrows would stay with the button instead of moving the deck.
export const chapterList = (deck, current) => {
    const pick = (event, slide) => {
        event.currentTarget.blur()
        deck.enter(slide)
    }

    return html`
        <ol>
            ${deck.chapters.map(
                ({ title, slide }) => html`
                    <li>
                        <button aria-current=${slide === current ? 'true' : nothing} @click=${(event) => pick(event, slide)}>
                            ${title}
                        </button>
                    </li>
                `,
            )}
        </ol>
    `
}

class FcToc extends LitElement {
    static styles = [
        chapterListStyles,
        css`
            :host {
                display: block;
                text-align: left;
            }
        `,
    ]

    render() {
        return chapterList(this.closest('fc-deck'))
    }
}

customElements.define('fc-toc', FcToc)
