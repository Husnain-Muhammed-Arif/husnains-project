# Husnain's project

An interactive 3D model of the arms and trunk for medical students: rotate it, zoom in, tap a part, and go through its layers.

This page shares the changed 3D models and the code that shows them, as the license of Z-Anatomy asks.

## What is here
- `public/models/`: the 3D models, and in `CREDITS.md` where they come from and what was changed
- `scripts/`: the Blender scripts that made them from the original files
- `src/`: the code that shows the models and works with them

## What is not here
The study notes, the clinical cases, the explanations of the injuries, the photos and the sound are not part of this copy. Neither is the code that does not depend on the models: the home screen, saved notes, settings, the party game and scores. A few plain files stand in for it, so this copy runs. What is not here is not under this license. It is © 2026 Husnain, all rights reserved.

## Run it
You need [Node.js](https://nodejs.org).

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm test` runs the tests.

## License
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), see `LICENSE.md`. If you use this, credit everyone named in `CREDITS.md`, link to the license, say what you changed, and share your version under the same license.

The models and the texts have not been checked by an anatomy expert. For study only, not for treating patients.
