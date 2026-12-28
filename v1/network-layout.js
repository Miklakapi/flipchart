// Places the elements of fc-network: columns follow the direction of connections, and every frame or lone
// element is a block which takes the free rows closest to what it is connected to.

const node = { height: 42, padding: 18, character: 9 }
const label = { character: 7.5, padding: 16 }
const frame = { side: 14, top: 28, bottom: 12 }
const curve = 44
const row = 88
const margin = 2

export function layout({ frames, chains }) {
    const links = unique(chains.flatMap((chain) => chain.links))
    const names = [...new Set([...chains.flatMap((chain) => chain.nodes), ...frames.flatMap((f) => f.members)])]
    const columns = columnsOf(names, links)
    const rows = rowsOf(blocksOf(names, frames, columns), links)
    const horizontal = horizontalOf(names, links, columns)

    const boxes = new Map(
        names.map((name) => {
            const { x, width } = horizontal[columns.get(name)]
            const y = margin + frame.top + rows.get(name) * row
            return [name, { name, x, y, width, height: node.height }]
        }),
    )
    const outlines = frames.map(({ name, members }) => outline(name, members.map((member) => boxes.get(member))))
    const shapes = [...boxes.values(), ...outlines]

    return {
        width: Math.max(...shapes.map((shape) => shape.x + shape.width)) + margin,
        height: Math.max(...shapes.map((shape) => shape.y + shape.height)) + margin,
        groups: groupsOf(chains, frames, outlines, boxes, links.map((link) => route(link, links, boxes, frames))),
    }
}

const unique = (links) => [...new Map(links.map((link) => [`${link.from}>${link.to}`, link])).values()]

// The column is the longest way to the element.
function columnsOf(names, links) {
    const columns = new Map(names.map((name) => [name, 0]))

    for (let pass = 0; pass <= names.length; pass++) {
        const behind = links.filter(({ from, to }) => columns.get(to) <= columns.get(from))
        if (!behind.length) {
            return columns
        }
        behind.forEach(({ from, to }) => columns.set(to, columns.get(from) + 1))
    }
    throw new Error('fc-network: connections must not form a loop')
}

// A block knows the columns it covers and the row of every member inside it.
function blocksOf(names, frames, columns) {
    const framed = frames.flatMap((f) => f.members)
    const twice = framed.find((name, index) => framed.indexOf(name) !== index)
    if (twice) {
        throw new Error(`fc-network: "${twice}" can be in one frame only`)
    }

    const block = (members) => {
        const covered = members.map((name) => columns.get(name))
        const stacks = [...new Set(covered)].map((column) => members.filter((name) => columns.get(name) === column))
        const height = Math.max(...stacks.map((stack) => stack.length))
        const offsets = new Map(
            stacks.flatMap((stack) => stack.map((name, index) => [name, (height - stack.length) / 2 + index])),
        )
        return { members, offsets, height, first: Math.min(...covered), last: Math.max(...covered), top: 0 }
    }
    const lone = names.filter((name) => !framed.includes(name)).map((name) => block([name]))

    return [...frames.map((f) => block(f.members)), ...lone].sort(
        (a, b) => a.first - b.first || names.indexOf(a.members[0]) - names.indexOf(b.members[0]),
    )
}

// First every block follows what leads to it, then moves to the middle of what it leads to.
function rowsOf(blocks, links) {
    const rows = new Map()
    const place = (block, placed, side, other) => {
        const distances = links
            .filter((link) => block.members.includes(link[side]) && !block.members.includes(link[other]))
            .filter((link) => rows.has(link[other]))
            .map((link) => rows.get(link[other]) - block.offsets.get(link[side]))
        const wanted = distances.length ? (Math.min(...distances) + Math.max(...distances)) / 2 : block.top

        block.top = closestFree(block, placed, Math.max(0, wanted))
        block.members.forEach((name) => rows.set(name, block.top + block.offsets.get(name)))
    }

    blocks.forEach((block, index) => place(block, blocks.slice(0, index), 'to', 'from'))
    blocks.toReversed().forEach((block) => {
        const others = blocks.filter((other) => other !== block)
        place(block, others, 'from', 'to')
    })

    return rows
}

function closestFree(block, placed, wanted) {
    const beside = placed.filter((other) => other.first <= block.last && block.first <= other.last)
    const free = (top) => beside.every((other) => top + block.height <= other.top || other.top + other.height <= top)
    const candidates = [wanted, ...beside.flatMap((other) => [other.top + other.height, other.top - block.height])]

    return candidates
        .filter((top) => top >= 0 && free(top))
        .sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || b - a)[0]
}

// The space between two columns fits the longest label and both sides of a frame.
function horizontalOf(names, links, columns) {
    const count = Math.max(...columns.values()) + 1
    const horizontal = []

    for (let column = 0, x = margin + frame.side; column < count; column++) {
        const inside = names.filter((name) => columns.get(name) === column)
        const incoming = links.filter((link) => columns.get(link.to) === column)
        const width = Math.max(...inside.map((name) => name.length * node.character + node.padding * 2))
        const text = Math.max(0, ...incoming.map((link) => (link.label ?? '').length * label.character))

        x += column ? curve + 2 * frame.side + (text ? text + label.padding : 0) : 0
        horizontal.push({ x, width })
        x += width
    }
    return horizontal
}

function outline(name, members) {
    const left = Math.min(...members.map((box) => box.x)) - frame.side
    const top = Math.min(...members.map((box) => box.y)) - frame.top
    const right = Math.max(...members.map((box) => box.x + box.width)) + frame.side
    const bottom = Math.max(...members.map((box) => box.y + box.height)) + frame.bottom

    return { name, x: left, y: top, width: right - left, height: bottom - top }
}

// The line bends near the element with many connections, so the label stays on its own straight part.
function route(link, links, boxes, frames) {
    const [from, to] = [boxes.get(link.from), boxes.get(link.to)]
    const start = { x: from.x + from.width, y: from.y + from.height / 2 }
    const end = { x: to.x, y: to.y + to.height / 2 }
    const early = links.filter((other) => other.from === link.from).length > 1
    const bend = early ? start.x : end.x - curve
    const middle = bend + curve / 2
    const labelled = early ? (bend + curve + end.x) / 2 : (start.x + bend) / 2
    const shared = frames.find((f) => f.members.includes(link.from) && f.members.includes(link.to))

    return {
        ...link,
        network: link.label ?? shared?.name,
        path: `M${start.x} ${start.y}H${bend}C${middle} ${start.y} ${middle} ${end.y} ${bend + curve} ${end.y}H${end.x}`,
        tip: end,
        at: { x: labelled, y: (early ? end.y : start.y) - 7 },
    }
}

// One group for every chain, holding what appears with it, so that steps build the picture up.
function groupsOf(chains, frames, outlines, boxes, links) {
    const drawn = new Set()
    const fresh = (items) => items.filter((item) => !drawn.has(item) && drawn.add(item))

    const groups = chains.map((chain) => ({
        frames: fresh(outlines.filter((_, index) => frames[index].members.some((m) => chain.nodes.includes(m)))),
        links: fresh(
            chain.links.map(({ from, to }) => links.find((link) => link.from === from && link.to === to)),
        ),
        nodes: fresh(chain.nodes.map((name) => boxes.get(name))),
    }))
    const rest = { frames: fresh(outlines), links: [], nodes: fresh([...boxes.values()]) }

    return rest.frames.length || rest.nodes.length ? [...groups, rest] : groups
}
