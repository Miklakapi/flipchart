import { LitElement, html, css } from './lit-all.min.js'
import { chapterList, chapterListStyles } from './toc.js'
import { shortcuts, shortcutsStyles } from './shortcuts.js'

const forward = ['ArrowRight', 'ArrowDown', 'PageDown', ' ']
const backward = ['ArrowLeft', 'ArrowUp', 'PageUp']
const jumps = { ArrowRight: 1, ArrowLeft: -1 }

// Looks through shadow roots, where the target of an event is only the host.
const comesFrom = (event, selector) => event.composedPath().find((element) => element.matches?.(selector))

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

    static styles = [
        chapterListStyles,
        shortcutsStyles,
        css`
            :host {
                display: block;
            }

            footer,
            .help {
                position: fixed;
                bottom: 0.6rem;
                color: var(--fc-muted);
                font-size: 0.7rem;
                font-variant-numeric: tabular-nums;
            }

            footer {
                right: 1rem;
            }

            footer button,
            .help {
                padding: 0;
                border: none;
                background: none;
                font: inherit;
                cursor: pointer;
            }

            footer button {
                color: inherit;
            }

            footer .theme {
                margin-right: 0.5rem;
                font-size: 1rem;
            }

            .help {
                left: 1rem;
                opacity: 0.35;
            }

            .help:hover,
            .help:focus-visible {
                opacity: 1;
            }

            :host([no-help]) .help {
                display: none;
            }

            dialog {
                box-sizing: border-box;
                width: min(26rem, 90vw);
                padding: 1.3rem;
                border: 1px solid var(--fc-line);
                border-radius: 0.8rem;
                background: var(--fc-background);
                color: var(--fc-text);
            }

            dialog:focus-visible {
                outline: none;
            }

            dialog::backdrop {
                background: rgb(0 0 0 / 0.4);
            }

            @media print {
                footer,
                .help {
                    display: none;
                }
            }
        `,
    ]

    constructor() {
        super()
        this.theme = 'paper'
        this.current = 0
        this.total = 0
    }

    get slides() {
        return [...this.querySelectorAll(':scope > fc-slide')]
    }

    // The first slide of a chapter names it.
    get chapters() {
        return this.slides
            .filter((slide) => slide.hasAttribute('chapter'))
            .map((slide) => ({ title: slide.getAttribute('chapter'), slide }))
    }

    get currentChapter() {
        return this.chapters.findLast(({ slide }) => this.slides.indexOf(this.titleOf(slide) ?? slide) <= this.current)
    }

    // With chapter-titles, a slide that starts a chapter gets a title slide of its own before it.
    // A slide with no-title is a title already.
    titleOf(slide) {
        const before = slide.previousElementSibling
        return before?.hasAttribute('chapter-title') ? before : undefined
    }

    addChapterTitles() {
        if (!this.hasAttribute('chapter-titles')) {
            return
        }

        this.chapters
            .filter(({ slide }) => !slide.hasAttribute('no-title') && !this.titleOf(slide))
            .forEach(({ title, slide }) => slide.before(this.createTitleSlide(title, slide)))
    }

    createTitleSlide(title, chapterSlide) {
        const number = this.chapters.findIndex(({ slide }) => slide === chapterSlide) + 1
        const slide = document.createElement('fc-slide')
        slide.setAttribute('center', '')
        slide.setAttribute('chapter-title', '')
        slide.innerHTML = '<p class="eyebrow"></p><h1></h1>'
        slide.querySelector('.eyebrow').textContent = `Chapter ${number}`
        slide.querySelector('h1').textContent = title
        return slide
    }

    get openDialog() {
        return this.shadowRoot.querySelector('dialog[open]')
    }

    connectedCallback() {
        super.connectedCallback()
        addEventListener('keydown', this.onKey)
        addEventListener('scroll', this.onScroll, { passive: true })
        addEventListener('resize', this.onResize)
        addEventListener('hashchange', this.goToHash)
        this.addEventListener('pointerdown', this.onPress)
        this.addEventListener('click', this.onClick)
        this.addEventListener('fc-show', this.onShow)
    }

    disconnectedCallback() {
        super.disconnectedCallback()
        removeEventListener('keydown', this.onKey)
        removeEventListener('scroll', this.onScroll)
        removeEventListener('resize', this.onResize)
        removeEventListener('hashchange', this.goToHash)
        this.removeEventListener('pointerdown', this.onPress)
        this.removeEventListener('click', this.onClick)
        this.removeEventListener('fc-show', this.onShow)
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

    onSlotChange = () => {
        this.addChapterTitles()
        this.track()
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

    // Puts the asked lines in the upper part of the screen, without leaving their slide.
    // A jump lights up code on the slides before the target too, those are ignored.
    onShow = ({ target, detail: { first, last, room } }) => {
        const slide = target.closest('fc-slide')
        if (slide !== this.slides[this.indexAt(this.position)]) {
            return
        }

        const { top } = bounds(first)
        const { bottom } = bounds(last)
        if (top >= this.position && bottom + room <= this.position + innerHeight) {
            return
        }

        const page = bounds(slide)
        const end = Math.max(page.top, page.bottom - innerHeight)
        this.scrollToPosition(Math.min(Math.max(top - innerHeight * 0.2, page.top), end))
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
        if (event.ctrlKey || event.metaKey || event.altKey) {
            return
        }

        if (this.openDialog) {
            this.onDialogKey(event)
            return
        }

        if (comesFrom(event, 'input, textarea, select, button')) {
            return
        }

        const command = { t: () => this.toggleTheme(), m: () => this.openChapters(), '?': () => this.openHelp() }[
            event.key.toLowerCase()
        ]
        if (command) {
            event.preventDefault()
            command()
            return
        }

        const jump = event.shiftKey && jumps[event.key]
        const back = backward.includes(event.key) || (event.key === ' ' && event.shiftKey)
        if (!jump && !back && !forward.includes(event.key)) {
            return
        }

        event.preventDefault()
        // A held key moves one step, not through the whole presentation.
        if (event.repeat) {
            return
        }

        if (jump) {
            this.skip(jump)
        } else {
            back ? this.back() : this.next()
        }
    }

    // The dialog closes itself on Escape, the arrows walk through its buttons.
    onDialogKey(event) {
        const dialog = this.openDialog
        const key = event.key.toLowerCase()

        if (key === (dialog.className === 'chapters' ? 'm' : '?')) {
            event.preventDefault()
            dialog.close()
            return
        }

        const direction = backward.includes(event.key) ? -1 : forward.includes(event.key) && event.key !== ' ' ? 1 : 0
        const buttons = [...dialog.querySelectorAll('button')]
        if (!direction || !buttons.length) {
            return
        }

        event.preventDefault()
        const focused = buttons.indexOf(this.shadowRoot.activeElement)
        buttons.at((focused + direction) % buttons.length).focus()
    }

    // The chapters are read again, and the current one gets the focus.
    async openChapters() {
        if (!this.chapters.length) {
            return
        }

        this.requestUpdate()
        await this.updateComplete
        this.shadowRoot.querySelector('.chapters').showModal()
        this.shadowRoot.querySelector('.chapters [aria-current]')?.focus()
    }

    openHelp() {
        this.shadowRoot.querySelector('.shortcuts').showModal()
    }

    // A click beside the content of a dialog lands on the dialog itself.
    onDialogClick(event) {
        if (event.target === event.currentTarget) {
            event.currentTarget.close()
        }
    }

    onPress = ({ clientX, clientY }) => {
        this.pressedAt = { x: clientX, y: clientY }
    }

    // A drag selects text. The selection cannot tell, as it hides what is inside a shadow root.
    isDrag({ clientX, clientY }) {
        return this.pressedAt && Math.hypot(clientX - this.pressedAt.x, clientY - this.pressedAt.y) > 5
    }

    onClick = (event) => {
        const link = comesFrom(event, 'a[href^="#"]')
        const linked = link && this.slideAt(link.hash)

        if (linked && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            event.preventDefault()
            this.enter(linked)
        } else if (!comesFrom(event, 'a, button, input, summary, dialog') && getSelection().isCollapsed && !this.isDrag(event)) {
            this.reveal(event.target.closest('fc-slide'))
        }
    }

    slideAt(hash) {
        return document.getElementById(decodeURIComponent(hash.slice(1)))?.closest('fc-slide')
    }

    goToHash = () => {
        const slide = this.slideAt(location.hash)
        if (slide) {
            this.enter(slide)
        }
    }

    // A chapter is entered through its title.
    enter(slide) {
        this.goTo(this.titleOf(slide) ?? slide)
    }

    // Jumping counts as having clicked through everything before the target,
    // and the target starts from the beginning.
    goTo(slide) {
        const named = slide.hasAttribute('chapter-title') ? slide.nextElementSibling : slide
        const target = this.slides.indexOf(slide)
        this.slides.forEach((other, index) => {
            other.querySelectorAll('[step]').forEach((step) => step.toggleAttribute('shown', index < target))
        })

        this.openDialog?.close()
        this.destination = undefined
        slide.scrollIntoView({ behavior: 'instant' })
        history.replaceState(null, '', named.id ? `#${named.id}` : location.href.split('#')[0])
        this.track()
    }

    skip(direction) {
        const slide = this.slides[this.indexAt(this.position) + direction]
        if (slide) {
            this.goTo(slide)
        }
    }

    // Diagrams draw their steps only after their first render.
    async firstUpdated() {
        await new Promise(requestAnimationFrame)
        this.goToHash()
    }

    // A closed dialog gives the focus back, it must not return to the button.
    blurAnd(open) {
        return (event) => {
            event.currentTarget.blur()
            open.call(this)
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

        if (shown && !this.isFurtherUp(shown)) {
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

    // Such a step waits too, or it would disappear before being seen again.
    isFurtherUp(element) {
        return element.getClientRects().length > 0 && bounds(element).top < this.position - 1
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
        const chapter = this.currentChapter

        return html`
            <slot @slotchange=${this.onSlotChange}></slot>
            <button class="help" title="Keyboard shortcuts (?)" @click=${this.blurAnd(this.openHelp)}>?</button>
            <footer>
                <button class="theme" title="Switch theme (T)" @click=${this.toggleTheme}>◐</button>
                <button title="Chapters (M)" @click=${this.blurAnd(this.openChapters)}>
                    ${chapter ? `${chapter.title} · ` : ''}${this.current + 1} / ${this.total}
                </button>
            </footer>
            <dialog class="chapters" @click=${this.onDialogClick}>${chapterList(this, chapter?.slide)}</dialog>
            <dialog class="shortcuts" @click=${this.onDialogClick}>${shortcuts}</dialog>
        `
    }
}

customElements.define('fc-deck', FcDeck)
