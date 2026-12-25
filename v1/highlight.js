const words = (list) => `(?<![\\w-])(?:${list.trim().split(/\s+/).join('|')})(?![\\w-])`

const number = /(?<![\w.-])(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)(?![\w.])/
const doubleQuoted = /"(?:\\.|[^"\\\n])*"/
const quoted = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/
const slashComment = /\/\/.*|\/\*[\s\S]*?\*\//
const hashComment = /(?<!\S)#.*/

// The order matters: where two rules match at the same place, the first one wins.
const languages = {
    js: {
        comment: slashComment,
        string: [quoted, /`(?:\\[\s\S]|[^`\\])*`/],
        keyword: words(`
            async await break case catch class const continue default delete do else export extends false finally for
            from function if import in instanceof let new null of return static super switch this throw true try typeof
            undefined var while yield
        `),
        number,
    },
    go: {
        comment: slashComment,
        string: [quoted, /`[^`]*`/],
        keyword: words(`
            any bool break byte case chan const continue default defer else error fallthrough false for func go goto if
            import int int64 interface map nil package range return rune select string struct switch true type var
        `),
        number,
    },
    python: {
        comment: hashComment,
        string: [/"""[\s\S]*?"""|'''[\s\S]*?'''/, quoted],
        keyword: words(`
            False None True and as assert async await break class continue def del elif else except finally for from
            global if import in is lambda nonlocal not or pass raise return try while with yield
        `),
        number,
    },
    bash: {
        comment: hashComment,
        string: /"(?:\\[\s\S]|[^"\\])*"|'[^']*'/,
        keyword: words('case do done elif else esac export fi for function if in local return then until while'),
        // The command: the first word of a line, or after a pipe and the like.
        name: /(?<=(?:^|[|;&]|\$\()[ \t]*)[A-Za-z_./][\w./-]*(?![\w./=-])/,
        number: [/\$\{?[\w@#?]+\}?/, /(?<!\S)--?[A-Za-z][\w-]*/, number],
    },
    json: {
        name: /"(?:\\.|[^"\\\n])*"(?=\s*:)/,
        string: doubleQuoted,
        keyword: words('true false null'),
        number,
    },
    yaml: {
        comment: hashComment,
        name: /(?<=^[ \t]*(?:- )?)[\w./-]+(?=:(?:\s|$))/,
        string: quoted,
        keyword: words('true false null'),
        number,
    },
    sql: {
        comment: /--.*|\/\*[\s\S]*?\*\//,
        string: /'(?:''|[^'])*'/,
        keyword: new RegExp(
            words(`
                add all alter and as asc begin between by case column commit constraint create default delete desc
                distinct drop else end exists foreign from group having in index inner insert into is join key left
                like limit not null offset on or order outer primary references returning right rollback select set
                table then union unique update values view when where with
            `),
            'i',
        ),
        number,
    },
    html: {
        comment: /<!--[\s\S]*?-->/,
        keyword: /<\/?[A-Za-z][\w-]*|<!\w+|\/?>/,
        name: /(?<=\s)[\w:-]+(?==)/,
        string: /(?<==)(?:"[^"]*"|'[^']*')/,
    },
}

const source = (rule) => [rule].flat().map((part) => part.source ?? part).join('|')

// One expression per language, with a named group for every kind.
const compile = (rules) => {
    const groups = Object.entries(rules).map(([kind, rule]) => `(?<${kind}>${source(rule)})`)
    const ignoreCase = Object.values(rules).some((rule) => rule.ignoreCase)

    return new RegExp(groups.join('|'), ignoreCase ? 'gmi' : 'gm')
}

const patterns = new Map(Object.entries(languages).map(([language, rules]) => [language, compile(rules)]))

function tokenize(code, pattern) {
    const tokens = []
    let end = 0

    for (const match of pattern ? code.matchAll(pattern) : []) {
        const [kind] = Object.entries(match.groups).find(([, text]) => text !== undefined)
        tokens.push({ text: code.slice(end, match.index) }, { text: match[0], kind })
        end = match.index + match[0].length
    }

    return [...tokens, { text: code.slice(end) }]
}

// A token can span several lines, such as a comment, so it is cut at every line break.
function splitLines(tokens) {
    const lines = [[]]

    tokens.forEach(({ text, kind }) => {
        text.split('\n').forEach((piece, index) => {
            if (index) {
                lines.push([])
            }
            if (piece) {
                lines.at(-1).push({ text: piece, kind })
            }
        })
    })

    return lines
}

// Lines of tokens. An unknown language, or none, leaves the code plain.
export const highlight = (code, language) => splitLines(tokenize(code, patterns.get(language)))
