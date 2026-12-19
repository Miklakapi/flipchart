import { html, svg, css, nothing } from './lit-all.min.js'
import { FcDiagram, addStyles } from './diagram.js'

// Drawing units, 20 of them make 1rem.
const column = 110
const lane = 90
const gutter = 150
const radius = 11
const colors = ['accent', 'good', 'warning', 'bad', 'muted']

class FcGit extends FcDiagram {
    // Replays the commands and records where every commit lands.
    parse(lines) {
        const branches = new Map([['main', { name: 'main', row: 0 }]])
        const tags = new Map()
        const commits = []
        let current = branches.get('main')

        const find = (name) => {
            const commit = tags.get(name) ?? branches.get(name)?.head
            if (!commit) {
                throw new Error(`fc-git: there is no commit at "${name}"`)
            }
            return commit
        }

        const commit = (label, merged) => {
            const next = { label, branch: current, column: commits.length, tags: [], parents: [current.head ?? current.start, merged] }
            commits.push(next)
            current.head = next
        }

        const commands = {
            commit: (...words) => commit(words.join(' ')),
            merge: (name, ...words) => commit(words.join(' '), find(name)),
            branch: (name, from, ref) => {
                const start = from === 'from' ? find(ref) : find(current.name)
                current = { name, row: branches.size, start }
                branches.set(name, current)
            },
            switch: (name) => {
                if (!branches.has(name)) {
                    throw new Error(`fc-git: there is no branch "${name}"`)
                }
                current = branches.get(name)
            },
            tag: (name) => {
                const tagged = find(current.name)
                tagged.tags.push(name)
                tags.set(name, tagged)
            },
        }

        for (const line of lines) {
            const [command, ...words] = line.split(/\s+/)
            if (!Object.hasOwn(commands, command)) {
                throw new Error(`fc-git: unknown command "${line}"`)
            }
            commands[command](...words)
        }

        return { commits, rows: branches.size }
    }

    draw({ commits, rows }) {
        const width = gutter + commits.length * column
        const height = rows * lane

        return html`
            <svg viewBox="0 0 ${width} ${height}" style="width: ${width / 20}rem">
                ${commits.map((commit) => this.drawCommit(commit))}
            </svg>
        `
    }

    drawCommit(commit) {
        const { x, y } = position(commit)
        const { branch, label, tags, parents } = commit
        const first = !parents[0] || parents[0].branch !== branch

        return svg`
            <g step=${this.steps ? '' : nothing} style=${color(branch)}>
                ${parents.filter(Boolean).map((parent) => {
                    // A merge line keeps the colour of the branch it brings in.
                    const source = parent === parents[1] ? parent.branch : branch
                    return svg`<path style=${color(source)} d=${edge(position(parent), { x, y })} />`
                })}
                ${first ? svg`<text class="branch" x="0" y=${y + 6}>${branch.name}</text>` : ''}
                <circle cx=${x} cy=${y} r=${radius} />
                <text x=${x} y=${y + 34}>${label}</text>
                ${tags.map((tag, index) => svg`<text class="tag" x=${x} y=${y - 22 - index * 20}>🏷 ${tag}</text>`)}
            </g>
        `
    }
}

const color = (branch) => `--lane: var(--fc-${colors[branch.row % colors.length]})`

const position = ({ column: index, branch }) => ({ x: gutter + index * column + column / 2, y: branch.row * lane + 45 })

// Lines between lanes bend within one column, a merge at its end and a new branch at its start.
function edge(start, end) {
    const from = { x: start.x + radius, y: start.y }
    const to = { x: end.x - radius, y: end.y }

    if (from.y === to.y) {
        return `M${from.x} ${from.y}H${to.x}`
    }

    const down = to.y > from.y
    const bend = down ? from.x : end.x - column + radius
    const middle = bend + column / 2 - radius
    const curve = `C${middle} ${from.y} ${middle} ${to.y} ${bend + column - radius * 2} ${to.y}`

    return down ? `M${from.x} ${from.y}${curve}H${to.x}` : `M${from.x} ${from.y}H${bend}${curve}`
}

addStyles(css`
    fc-git {
        display: block;
    }

    fc-git svg {
        display: block;
        max-width: 100%;
        height: auto;
        overflow: visible;
    }

    fc-git path {
        fill: none;
        stroke: var(--lane);
        stroke-width: 4;
    }

    fc-git circle {
        fill: var(--fc-background);
        stroke: var(--lane);
        stroke-width: 5;
    }

    fc-git text {
        fill: var(--fc-muted);
        font-size: 15px;
        text-anchor: middle;
    }

    fc-git .branch {
        fill: var(--lane);
        font-size: 18px;
        font-weight: 600;
        text-anchor: start;
    }

    fc-git .tag {
        fill: var(--fc-text);
        font-weight: 600;
    }
`)

customElements.define('fc-git', FcGit)
