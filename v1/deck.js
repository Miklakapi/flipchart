import { LitElement, html, css } from './lit-all.min.js'

const forward = ['ArrowRight', 'ArrowDown', 'PageDown', ' ']
const backward = ['ArrowLeft', 'ArrowUp', 'PageUp']

class FcDeck extends LitElement {
    static properties = {
        theme: {},
        current: { state: true },
        total: { state: true },
    }

    static styles = css`
        :host {
            display: block;
        }

        footer {
            position: fixed;
            right: 1rem;
            bottom: 0.6rem;
            color: var(--fc-muted);
            font-size: 0.7rem;
            font-variant-numeric: tabular-nums;
        }

        button {
            margin-right: 0.5rem;
            padding: 0;
            border: none;
            background: none;
            color: inherit;
            font-size: 1rem;
            cursor: pointer;
        }

        @media print {
            footer {
                display: none;
            }
        }
    `

    constructor() {
        super()
        this.theme = 'paper'
        this.current = 0
        this.total = 0
    }

    get slides() {
        return [...this.querySelectorAll(':scope > fc-slide')]
    }

    connectedCallback() {
        super.connectedCallback()
        addEventListener('keydown', this.onKey)
        addEventListener('scroll', this.track, { passive: true })
        addEventListener('resize', this.onResize)
        this.addEventListener('click', this.onClick)
    }

    disconnectedCallback() {
        super.disconnectedCallback()
        removeEventListener('keydown', this.onKey)
        removeEventListener('scroll', this.track)
        removeEventListener('resize', this.onResize)
        this.removeEventListener('click', this.onClick)
    }

    // The slide in the middle of the screen is the current one.
    track = () => {
        const slides = this.slides
        this.total = slides.length
        this.current = Math.max(
            0,
            slides.findLastIndex((slide) => slide.getBoundingClientRect().top < innerHeight / 2),
        )
    }

    updated(changed) {
        if (changed.has('theme')) {
            document.documentElement.dataset.theme = this.theme
        }
    }

    // Without the blur the space bar would press the button again instead of moving on.
    toggleTheme(event) {
        this.theme = this.theme === 'night' ? 'paper' : 'night'
        event?.currentTarget.blur()
    }

    // A locked deck cannot be scrolled back into place by hand, so it does that itself.
    onResize = () => {
        if (this.hasAttribute('locked')) {
            this.slides[this.current]?.scrollIntoView()
        }
        this.track()
    }

    onKey = (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, textarea, select, button')) {
            return
        }

        if (event.key === 't') {
            this.toggleTheme()
            return
        }

        const back = backward.includes(event.key) || (event.key === ' ' && event.shiftKey)
        if (!back && !forward.includes(event.key)) {
            return
        }

        event.preventDefault()
        back ? this.back() : this.next()
    }

    onClick = (event) => {
        if (!event.target.closest('a, button, input, summary') && getSelection().isCollapsed) {
            this.reveal(event.target.closest('fc-slide'))
        }
    }

    next() {
        this.track()
        const slide = this.slides[this.current]

        if (this.reveal(slide)) {
            return
        }

        if (slide.getBoundingClientRect().bottom > innerHeight + 1) {
            scrollBy({ top: innerHeight * 0.8, behavior: 'smooth' })
            return
        }

        this.slides[this.current + 1]?.scrollIntoView({ behavior: 'smooth' })
    }

    back() {
        this.track()
        const slide = this.slides[this.current]
        const shown = [...slide.querySelectorAll('[step][shown]')].at(-1)

        if (shown) {
            shown.removeAttribute('shown')
            return
        }

        if (slide.getBoundingClientRect().top < -1) {
            scrollBy({ top: -innerHeight * 0.8, behavior: 'smooth' })
            return
        }

        this.slides[this.current - 1]?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }

    reveal(slide) {
        const step = slide?.querySelector('[step]:not([shown])')
        step?.setAttribute('shown', '')
        step?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        return Boolean(step)
    }

    render() {
        return html`
            <slot @slotchange=${this.track}></slot>
            <footer>
                <button title="Switch theme (T)" @click=${this.toggleTheme}>◐</button>
                ${this.current + 1} / ${this.total}
            </footer>
        `
    }
}

customElements.define('fc-deck', FcDeck)
