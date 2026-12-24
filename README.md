# Guitarra desde cero · Guitar from zero

**[Abrir el sitio / Open the site](https://arielik.github.io/my-guitar-learning-curve/)**

**Español.** Un curso de guitarra eléctrica en 21 lecciones para quien nunca agarró una. Es una página web: no hay que instalar nada.

**English.** An electric guitar course in 21 lessons for someone who has never held one. It is a web page: there is nothing to install.

It pairs with [guitar-rock-gods](https://github.com/arielik/guitar-rock-gods), a tutor that runs on your computer, listens to you play and tells you what to fix.

## Development

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # local site
npm run check    # shared data, lint, tests and build
```

Pushing to `main` deploys to GitHub Pages. The first time, set **Settings → Pages → Source** to **GitHub Actions**.

What is done and what is next: [PLAN.md](PLAN.md). The score format: [shared/README.md](shared/README.md).
