# Samar Creative Studio website

Open `index.html` in a browser. To publish, upload this whole folder to your web host.
The close-up city views stream satellite imagery, so they need an internet connection.

- **Contact details, projects and globe locations:** `js/content.js`. Contact details left as "" stay hidden.
- **Page text:** `index.html`
- **Colours and layout:** `css/style.css`
- **Globe and camera flights:** `src/globe.js`. **Page behaviour:** `src/main.js`. After changing either, run `npm install` once, then `npm run build`.
- **Buildings:** `js/places/` holds the building footprints for each location. If you move a project, its buildings file needs regenerating.

## Map and image sources (keep the on-screen credits)
- Satellite imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics), loaded live. Check Esri's terms for commercial use before launch.
- Buildings: OpenStreetMap contributors (ODbL), via OpenFreeMap.
- Globe, night lights and clouds: NASA-based textures from the three-globe package (MIT).
