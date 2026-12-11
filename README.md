# 🏝️ Mind Island — a visual second brain

An interactive 3D "second brain": a cozy glass cabin on a floating island, surrounded by a glowing knowledge graph of your notes.
Objects in the cabin are doorways into parts of your life, and every note is a glowing node in the sky, connected to related thoughts.

> Built with plain JavaScript and [Three.js](https://threejs.org/). No build step, no frameworks.

<!-- Add a screenshot or GIF here once you've run it:  ![Mind Island](docs/screenshot.png) -->

## ✨ Features

- **Procedural 3D world**: floating island, animated waterfalls, trees, mushrooms and a two-floor glass cabin, all built from code (no 3D model files).
- **Clickable cabin objects**: desk → *Code*, bookshelf → *Reading*, chair → *Journal*, stove → *Health*, terrarium → *Ideas*, photo wall → *People*, whiteboard → *Projects*.
- **Knowledge graph**: about 40 notes laid out with a custom **force-directed layout** (node repulsion plus springs along links).
- **Living signals**: light pulses travel along the connections between thoughts.
- **Note editor**: rename notes, write in them, follow their links, or add new linked thoughts. Changes are saved in `localStorage`.
- **Cinematic camera**: smooth fly-to animations, a "Brain view" zoom-out, and an automatic **Tour** mode.
- **Search** and a colour legend to jump to any thought.
- Bloom post-processing, shadows, and HTML labels in 3D space (`CSS2DRenderer`).

## 🚀 Run it locally

The page uses ES modules, so it must be served over HTTP. Opening `index.html` directly with `file://` will not work.

Pick any one of these:

```bash
# Node
npx serve .

# Python
python -m http.server 8000
```

Then open the printed address (for example http://localhost:8000).
In VS Code, the **Live Server** extension also works: right-click `index.html` and choose **Open with Live Server**.

## 🌐 Put it online for free (GitHub Pages)

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, then select `main` and `/ (root)`, and save.
4. After a minute, the site is live at `https://<your-username>.github.io/<repo-name>/`.

## 🧠 Make it your own

All the notes are in `js/main.js`, near the top:

- `GROUPS`: the categories and their colours.
- `SEED`: the notes in each category, written as `[title, note text]`.
- `CROSS`: extra links between notes in different categories.

Edits you make in the app are stored in your browser. To reset them, run `localStorage.removeItem('mindisland.v1')` in the browser console.

## 🗂️ Project structure

```
mind-island/
├── index.html      # page layout and UI
├── css/style.css   # styling for the HUD, panel and labels
└── js/main.js      # 3D scene, island, cabin, graph, interaction
```

## 🛠️ Ideas for next steps

- Import notes from Markdown or Obsidian files and turn `[[wikilinks]]` into graph edges.
- Ask an AI model to suggest links between notes.
- Add a day/night cycle and ambient sound.
- Make the controls work better on touch screens.

## 📄 License

MIT. See [LICENSE](LICENSE).
