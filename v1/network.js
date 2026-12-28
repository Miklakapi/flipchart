import { css, nothing, svg } from './lit-all.min.js'
import { FcDiagram, addStyles } from './diagram.js'
import { layout } from './network-layout.js'

const frameLine = /^\[(.+?)\]\s*(.+)$/
const arrow = /\s+(?:-([^\s>][^>]*?))?->\s+/
const colors = ['accent', 'good', 'warning', 'bad']

class FcNetwork extends FcDiagram {
    // "[name] a, b" puts a frame around elements, every other line is a chain of connections.
    parse(lines) {
        const frames = lines.filter((line) => line.startsWith('[')).map(parseFrame)
        const chains = lines.filter((line) => !line.startsWith('[')).map(parseChain)

        return { frames, chains }
    }

    draw(network) {
        const { width, height, groups } = layout(network)
        const outer = new Set(groups.flatMap(({ frames }) => frames.filter((f) => f.outer).map((f) => f.name)))
        const names = [
            ...new Set([
                ...network.chains.flatMap(({ links }) => links.map(({ label }) => label)),
                ...network.frames.map(({ name }) => name),
            ]),
        ].filter((name) => name && !outer.has(name))
        const color = (name) => (names.includes(name) ? `--line: var(--fc-${colors[names.indexOf(name) % colors.length]})` : '')

        return svg`
            <svg viewBox="0 0 ${width} ${height}" style="width: ${width / 16}rem">
                ${groups.map(
                    ({ frames, links, nodes }) => svg`
                        <g step=${this.steps ? '' : nothing}>
                            ${frames.map((frame) => drawFrame(frame, color(frame.name)))}
                            ${links.map((link) => drawLink(link, color(link.network)))}
                            ${nodes.map(drawNode)}
                        </g>
                    `,
                )}
            </svg>
        `
    }
}

function parseFrame(line) {
    const [, name, members] = line.match(frameLine) ?? []
    if (!name) {
        throw new Error(`fc-network: expected "[name] first, second", got "${line}"`)
    }
    return { name, members: members.split(',').map((member) => member.trim()) }
}

// The split keeps the labels, so names and labels take turns: a, label, b, label, c.
function parseChain(line) {
    const parts = line.split(arrow)
    const nodes = parts.filter((_, index) => index % 2 === 0)
    if (nodes.length < 2 || nodes.some((node) => node.includes('->'))) {
        throw new Error(`fc-network: expected "First -> Second" or "First -label-> Second", got "${line}"`)
    }
    const links = nodes.slice(1).map((to, index) => ({ from: nodes[index], to, label: parts[index * 2 + 1] }))

    return { nodes, links }
}

const drawFrame = ({ name, x, y, width, height }, color) => svg`
    <rect class="frame" style=${color} x=${x} y=${y} width=${width} height=${height} rx="10" />
    <text class="title" style=${color} x=${x + 12} y=${y + 19}>${name}</text>
`

const drawLink = ({ path, tip, label, at }, color) => svg`
    <path class="link" style=${color} d=${path} />
    <path class="tip" style=${color} d="M${tip.x} ${tip.y}l-9 -5v10z" />
    ${label ? svg`<text class="label" style=${color} x=${at.x} y=${at.y}>${label}</text>` : ''}
`

const drawNode = ({ name, x, y, width, height }) => svg`
    <rect class="node" x=${x} y=${y} width=${width} height=${height} rx="8" />
    <text class="name" x=${x + width / 2} y=${y + height / 2}>${name}</text>
`

addStyles(css`
    fc-network {
        display: block;
    }

    fc-network svg {
        --line: var(--fc-muted);
        display: block;
        max-width: 100%;
        height: auto;
        margin: auto;
    }

    fc-network .node {
        fill: var(--fc-surface);
        stroke: var(--fc-line);
        stroke-width: 1.5;
    }

    fc-network .frame {
        fill: none;
        stroke: var(--line);
        stroke-width: 1.5;
        stroke-dasharray: 6 5;
    }

    fc-network .link {
        fill: none;
        stroke: var(--line);
        stroke-width: 2.5;
    }

    fc-network .tip {
        fill: var(--line);
    }

    fc-network text {
        fill: var(--fc-text);
        font-size: 15px;
    }

    fc-network .name {
        font-weight: 600;
        text-anchor: middle;
        dominant-baseline: central;
    }

    fc-network .label {
        fill: var(--line);
        font-size: 13px;
        text-anchor: middle;
    }

    fc-network .title {
        fill: var(--line);
        font-size: 13px;
        font-weight: 700;
    }
`)

customElements.define('fc-network', FcNetwork)
