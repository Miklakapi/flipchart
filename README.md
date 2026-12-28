# flipchart

![license](https://img.shields.io/badge/license-MIT-blue)

Presentations in a single HTML file, built from web components. No installation and no build step.

[Live demo](https://miklakapi.github.io/flipchart/) with every element, its source is [index.html](index.html).

## Quick start

Save this as an `.html` file and open it in a browser. The engine is loaded from the internet. The `<style>` hides the page until the engine is loaded, so the bare text does not flash.

```html
<!doctype html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>My presentation</title>
        <script type="module" src="https://miklakapi.github.io/flipchart/v1/flipchart.js"></script>
        <style>
            fc-deck:not(:defined) {
                visibility: hidden;
            }
        </style>
    </head>
    <body>
        <fc-deck>
            <fc-slide center>
                <h1>Title</h1>
                <p class="lead">What it is about.</p>
            </fc-slide>

            <fc-slide>
                <h2>First point</h2>
                <p step>Shown after the first key press.</p>
            </fc-slide>
        </fc-deck>
    </body>
</html>
```

## Controls

| Action                      | Keys                             |
| --------------------------- | -------------------------------- |
| Next step or slide          | `↓` `→` `Space` `PageDown`       |
| Previous                    | `↑` `←` `Shift+Space` `PageUp`   |
| Next step                   | click on the slide               |
| Skip a whole slide            | `Shift+→` `Shift+←`            |
| Chapters                      | `M` or click on the counter    |
| Switch between light and dark | `T` or `◐` in the corner       |
| List of keys                  | `?` or `?` in the corner       |

Presentation remotes work too.

## Deck and slides

- `<fc-deck>` holds the slides. `theme="night"` starts it dark, `locked` turns off mouse scrolling so only the keys move it, `no-help` hides the `?` button.
- `<fc-slide>` fills at least the screen and grows with its content. `center` centres it.
- `step` on any element hides it until its turn.

## Chapters and jumps

`chapter` on a slide starts a chapter. `<fc-toc>` lists them all, and the counter shows the current one.

`chapter-titles` on `<fc-deck>` puts a title slide before every chapter, made from the name of the chapter. `no-title` on a slide skips it, for a slide that is a title itself.

A link to the `id` of a slide jumps there, also when the address of the presentation ends with it.

```html
<fc-slide chapter="Tags" id="tags">
    <h2>What a tag is</h2>
    <p>Know this already? <a href="#hotfix">Skip to hotfixes</a>.</p>
</fc-slide>
```

A jump shows everything before the target, and the target starts from its first step. A jump to the first slide of a chapter lands on its title.

## Text

Headings, paragraphs, lists, tables, quotes and inline `<code>` are plain HTML. Three classes add to them:

- `eyebrow` – a small label above a heading,
- `lead` – a larger introduction,
- `muted` – a side remark.

## Layout

`<fc-columns>` puts its children side by side, with `wrap` two per row.

`<fc-card>` and `<fc-note>` take `tone="good"`, `"warning"` or `"bad"`. A card can have a `heading`.

```html
<fc-columns>
    <fc-card heading="Today" tone="bad">…</fc-card>
    <fc-card heading="Proposal" tone="good">…</fc-card>
</fc-columns>
<fc-note tone="warning">Watch out for this.</fc-note>
```

## Code

Indent the code along with the HTML, the extra indentation is removed. `heading` adds a title bar. Each `<fc-line>` after the code is one step: `at` lights up a line or a range, and its text appears under the code. In a block taller than the screen the slide scrolls to the lit lines, and the text stays at the bottom. The code goes back to plain when a later step of the slide appears.

`language` colours the code: `bash`, `go`, `html`, `js`, `json`, `python`, `sql` or `yaml`. Without it the code stays plain.

```html
<fc-code heading="bash" language="bash">
    git switch main
    git tag v1.4.0
    git push origin v1.4.0
    <fc-line at="1">Start from an up to date main.</fc-line>
    <fc-line at="2-3">Tag it and publish the tag.</fc-line>
</fc-code>
```

Code containing tags, such as HTML, has to be wrapped in `<script type="text/plain">`.

## Diagrams

The layout is computed from the text. With `steps` a diagram appears piece by piece.

### Flow

Every line is a separate chain.

```html
<fc-flow steps>
    beans -> grinder -> hot water -> cup
</fc-flow>
```

### Sequence

`From -> To: message`, with `-->` for a reply. The same name on both sides is a message to oneself.

```html
<fc-sequence steps>
    Browser -> Server: login and password
    Server -> Server: check the password
    Server --> Browser: access token
</fc-sequence>
```

### Network

Who talks to whom, from left to right. Every line is a chain, and an element named twice is drawn once. `-name->` labels a connection, and lines with the same label share a colour. `[name] first, second` puts a frame around elements. A frame which lists all the elements of another goes around it.

```html
<fc-network steps>
    proxy -public-> shop -> database
    proxy -public-> blog -> database
    [private] shop, blog, database
    [server] proxy, shop, blog, database
</fc-network>
```

Frames cannot overlap in any other way, and connections cannot form a loop. A connection which skips a column may run behind an element.

### Git

The history starts on `main`.

| Command                   | Effect                                                   |
| ------------------------- | -------------------------------------------------------- |
| `commit [label]`          | commit on the current branch                             |
| `tag name`                | tag on its last commit                                   |
| `branch name [from ref]`  | new branch, also from a tag or branch, and switch to it  |
| `switch name`             | change the current branch                                |
| `merge branch [label]`    | merge a branch into the current one                      |

```html
<fc-git steps>
    commit
    tag v1.0
    branch hotfix from v1.0
    commit fix login
    switch main
    merge hotfix
</fc-git>
```

## Colours

Override any of the variables in your presentation:

```html
<style>
    :root {
        --fc-accent: #7a3db8;
    }
</style>
```

The others are `--fc-background`, `--fc-surface`, `--fc-text`, `--fc-muted`, `--fc-line`, `--fc-code`, `--fc-good`, `--fc-warning` and `--fc-bad`. A value set this way applies to both themes, use `:root[data-theme='night']` for the dark one only.

## Development

```bash
python3 -m http.server
```

A change that would break existing presentations goes to a new `v2/` folder, `v1/` stays.
