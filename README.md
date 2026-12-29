# GalaxyHop 💫

Explore the solar system from a compact browser dashboard. GalaxyHop combines a rotatable 3D view, educational world profiles, a gravity-based avatar simulator, environment comparisons, and NASA imagery.

**Author:** Bernadette Burks  
**Created:** May 17, 2026

## Run GalaxyHop with Streamlit

Install the dependency and launch the full-bleed dashboard:

```bash
python -m pip install -r requirements.txt
streamlit run streamlit_app.py
```

The Streamlit entry point embeds the dashboard with `st.iframe`, removes the surrounding Streamlit chrome, and embeds the bundled Hyperion model directly. NASA API calls are made by the browser using NASA's public endpoints. A personal NASA API key can be saved in the dashboard settings; `DEMO_KEY` is used otherwise.

## Run the standalone local server

The original standard-library server is also available (Python 3.10 or newer):

```bash
python main.py
```

Open **http://127.0.0.1:8000** in a browser. Stop the local server with `Ctrl+C`. Set `GALAXYHOP_PORT` to use a different local port.

Three.js is loaded from jsDelivr for the interactive WebGL viewer. NASA APOD and Mars rover imagery use NASA's public API. GalaxyHop starts with `DEMO_KEY`; add a personal key using the gear button for higher request limits. A key can also be set before launch with `NASA_API_KEY`.

## Dashboard features

### Planet Explorer

Browse planets, moons, and selected small bodies in the catalog. Profiles show gravity, mean temperature, atmosphere, a relative radiation category, day length, an educational survivability index, and a short field note. The gravity and temperature values are from the existing `src/data/planets.py` catalog. Day length, radiation, atmosphere descriptions, and survivability are educational reference estimates and should not be used for mission planning.

### 3D Planet Viewer

Drag to rotate and use the wheel or trackpad to zoom. Use the reset control to return to the initial view. GalaxyHop loads the bundled Hyperion GLB model when Hyperion is selected and builds an interactive procedural sphere for other destinations until more GLB models are added.

### Avatar Simulation

Enter Earth weight and jump height to estimate their equivalents at the selected body's surface gravity. The simulation uses the existing calculator relationship: weight scales with gravity, and jump height scales inversely with gravity. These are simplified comparisons and ignore suits, terrain, and biological limits.

### Weather and Environment

The environment panel translates the selected body's catalog temperature and atmosphere into illustrative pressure and comfort indicators. These are educational visualizations, not live forecasts or detailed atmospheric models.

### NASA Open API

The archive panel displays NASA's Astronomy Picture of the Day. Open NASA Images from the world profile to search NASA's image library for the selected body. Load rover photos to browse Curiosity images. NASA requests are proxied by the local Python server so the browser can use the same-origin dashboard endpoint.

## Project layout

```text
main.py                 Local web server entry point
src/data/planets.py     Celestial-body catalog
src/logic/calculator.py Gravity calculations
src/web/index.html      Dashboard structure
src/web/styles.css      Responsive dark theme and logo-inspired pink accents
src/web/app.js          UI, 3D viewer, simulator, and API requests
src/web/server.py       Static file server and NASA API proxy
src/assets/3d/          Bundled 3D model(s)
src/assets/images/      Bundled image assets
```

## Future ideas

- Add verified surface images and GLB models for every catalog destination.
- Add location- and date-based rover browsing and APOD history.
- Connect an actual planetary weather dataset and document its source and update cadence.
- Add accessibility controls for reduced motion, larger text, and keyboard camera navigation.

