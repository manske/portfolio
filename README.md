# Nathan Manske — Design Engineer

Source for **[manske.design](https://manske.design)**, my portfolio. I design interfaces and build them, mostly for data-heavy scientific software.

## Selected work

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/latchbio-console"><img src="src/images/latch-console/latch-console-card.webp" alt="LatchBio Console"></a>
      <br><b><a href="https://manske.design/work/latchbio-console">LatchBio Console</a></b>
      <br><sub>Product Design, Front End</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/h5ad-viewer"><img src="src/images/h5ad-viewer/h5ad-viewer-card.webp" alt="LatchBio h5ad Widget"></a>
      <br><b><a href="https://manske.design/work/h5ad-viewer">LatchBio: h5ad Widget</a></b>
      <br><sub>Design Engineering, Data Viz</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/recompressor"><img src="src/images/recompressor/recompressor-design-card.jpg" alt="Recompressor"></a>
      <br><b><a href="https://manske.design/work/recompressor">Recompressor</a></b>
      <br><sub>Design, UI, Development</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/delta-air-lines"><img src="src/images/delta/delta-card.jpg" alt="Delta Air Lines"></a>
      <br><b><a href="https://manske.design/work/delta-air-lines">Delta Air Lines</a></b>
      <br><sub>Animation, Web Design, UI</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/lusitania-typeface"><img src="src/images/lusitania-typeface/lusitania-card.jpg" alt="Lusitania Typeface"></a>
      <br><b><a href="https://manske.design/work/lusitania-typeface">Lusitania Typeface</a></b>
      <br><sub>Typeface Development</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://manske.design/work/code-drawings"><img src="src/images/code-drawings/code-drawing-card.jpg" alt="Code Drawings"></a>
      <br><b><a href="https://manske.design/work/code-drawings">Code Drawings</a></b>
      <br><sub>Poster Series</sub>
    </td>
  </tr>
</table>

## How it's built

- **[Next.js 14](https://nextjs.org/)** (App Router) with TypeScript and CSS Modules
- **[Framer Motion](https://motion.dev/)** for the case-study animations
- **[igv.js](https://github.com/igvteam/igv.js)** and a custom WebGL/canvas renderer for the live genomics and single-cell demos
- Live, interactive mockups instead of screenshots wherever possible: the console and h5ad case studies run real UI on bundled public data

```
src/
  app/          routes: home, about, and one folder per case study under work/
  components/   shared layout, cards, nav, media
  projects/     the interactive pieces embedded in each case study
  images/       card art and case-study media
scripts/        data prep and visual-regression checks for the console mockups
```

## Running locally

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

---

© Nathan Manske. The code is here to read; the writing, images and typefaces are not licensed for reuse.
