# Wallspan

Measure a room with an iPhone in Safari, save its plan, see which real furniture fits, and find shops nearby. Walk through the furnished room in 3D with live distances. Plain HTML, CSS and JavaScript: no build, no keys, no server.

**Live:** https://mazkk123.github.io/room-measurement-and-furniture-recommendation-app/

## Hosting
GitHub Pages serves the root of `main` (Settings > Pages > Deploy from a branch > `main`, `/ (root)`). On the iPhone, open the live address in Safari, then Share > Add to Home Screen.

Camera, tilt and location all need https, which Pages provides.

## How it measures
- **Live camera:** distance on the floor = lens height x tan(tilt from straight down). Turning on the spot gives widths and whole rooms. One degree of tilt error is about 5 in at 9 ft, and grows with distance. The screen shows the error as you aim.
- **Photo:** four corners of an object of known size correct the perspective of that one flat surface.
- Safari has no WebXR AR or LiDAR access, so a web page cannot match a native LiDAR scan. That needs an App Store app using Apple's RoomPlan.

## Files
`geometry.js` maths and fit check (`node test.js` tests it), `scan.js` camera, `room3d.js` 3D view (uses `vendor/three.min.js`, Three.js r128, MIT), `app.js` screens, `catalog.js` products. Rooms stay in the browser's storage. Doors and windows are stored per wall and count in the fit check.

Add furniture by adding a line to `catalog.js`. Each product has US and/or UK details, read from the shops' pages on 31 December 2026; they will go out of date. Product photos load from IKEA's site and belong to IKEA: get permission before using them in anything commercial. If one fails to load, a scale drawing takes its place.

Shop search uses OpenStreetMap's public Nominatim service, which is meant for light use. Switch to a paid provider before any real launch.
