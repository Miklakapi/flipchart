import { LitElement, html, css } from './lit-all.min.js'

const forward = ['ArrowRight', 'ArrowDown', 'PageDown', ' ']
const backward = ['ArrowLeft', 'ArrowUp', 'PageUp']

// Where an element is on the page, whatever is on the screen right now.
const bounds = (element) => {
    const { top, bottom } = element.getBoundingClientRect()
    return { top: top + scrollY, bottom: bottom + scrollY }
}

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
        addEventListener('scroll', this.onScroll, { passive: true })
        addEventListener('resize', this.onResize)
        this.addEventListener('click', this.onClick)
    }

    disconnectedCallback() {
        super.disconnectedCallback()
        removeEventListener('keydown', this.onKey)
        removeEventListener('scroll', this.onScroll)
        removeEventListener('resize', this.onResize)
        this.removeEventListener('click', this.onClick)
    }

    // While a smooth scroll is on its way, the keys count from where it is heading.
    get position() {
        return this.destination ?? scrollY
    }

    // The slide in the middle of the screen is the current one.
    indexAt(position) {
        return Math.max(
            0,
            this.slides.findLastIndex((slide) => bounds(slide).top < position + innerHeight / 2),
        )
    }

    track = () => {
        this.total = this.slides.length
        this.current = this.indexAt(scrollY)
    }

    // The destination is forgotten once the page stands still.
    onScroll = () => {
        this.track()
        clearTimeout(this.settling)
        this.settling = setTimeout(() => (this.destination = undefined), 150)
    }

    scrollToPosition(top) {
        this.destination = top
        scrollTo({ top, behavior: 'smooth' })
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
        this.destination = undefined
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
        // A held key moves one step, not through the whole presentation.
        if (event.repeat) {
            return
        }
        back ? this.back() : this.next()
    }

    onClick = (event) => {
        if (!event.target.closest('a, button, input, summary') && getSelection().isCollapsed) {
            this.reveal(event.target.closest('fc-slide'))
        }
    }

    next() {
        const index = this.indexAt(this.position)
        const slide = this.slides[index]

        if (this.reveal(slide)) {
            return
        }

        const { bottom } = bounds(slide)
        if (bottom > this.position + innerHeight + 1) {
            this.scrollToPosition(Math.min(this.position + innerHeight * 0.8, bottom - innerHeight))
            return
        }

        const following = this.slides[index + 1]
        if (following) {
            this.scrollToPosition(bounds(following).top)
        }
    }

    back() {
        const index = this.indexAt(this.position)
        const slide = this.slides[index]
        const shown = [...slide.querySelectorAll('[step][shown]')].at(-1)

        if (shown) {
            shown.removeAttribute('shown')
            return
        }

        const { top } = bounds(slide)
        if (top < this.position - 1) {
            this.scrollToPosition(Math.max(this.position - innerHeight * 0.8, top))
            return
        }

        const previous = this.slides[index - 1]
        if (previous) {
            this.scrollToPosition(bounds(previous).bottom - innerHeight)
        }
    }

    reveal(slide) {
        const step = slide?.querySelector('[step]:not([shown])')
        if (!step || this.isFurtherDown(step)) {
            return false
        }

        step.setAttribute('shown', '')
        this.keepInView(step)
        return true
    }

    // Such a step waits, or the text above it would be jumped over.
    isFurtherDown(element) {
        return element.getClientRects().length > 0 && bounds(element).top >= this.position + innerHeight
    }

    // Markers of highlighted code take no space, there is nothing to scroll to.
    keepInView(element) {
        if (!element?.getClientRects().length) {
            return
        }

        const { top, bottom } = bounds(element)
        if (bottom > this.position + innerHeight) {
            this.scrollToPosition(bottom - innerHeight)
        } else if (top < this.position) {
            this.scrollToPosition(top)
        }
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
