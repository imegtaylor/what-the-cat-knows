# What the Cat Knows

Christmas Eve, about a foot off the floor. A star is dying on top of the tree, and only the cat knows where it belongs.

A small 3D world for phones and computers. Everything in it is made by code: the room, the snow, the cat and his 200,000 hairs, the light, the music. There are no models, photos, textures or recordings. The only thing from outside is a typeface, [Fraunces](https://fonts.google.com/specimen/Fraunces).

## Run it

```
npm install
npm start
```

Then open http://localhost:4000. `npm run build` puts the finished site in `public`.

## Where things are

- `src/app.js` is the loop, the camera, and what a tap means.
- `src/body.js`, `cat.js`, `rig.js`, `mover.js` and `charm.js` are the cat: his shape, his coat, his bones, how he walks, and what happens when you pet him.
- `src/room.js`, `cozy.js`, `homely.js` and `house.js` are the living room. `areas_house.js` is everything he can get into there.
- `src/hub.js`, `small.js`, `small2.js`, `yard.js` and `term.js` are the other places. `ending.js` is what they find when they come downstairs.
- `src/guide.js` is the gold paw, the dots and the tips.
- `src/solid.js` and `nav.js` keep him from walking through things.
- `src/gfx.js` is the picture: light, shade, reflections, lens and colour. `src/paint.js` paints the boards, the rug and the fine grain that everything else shares.

## How the picture is made

Each place carries its own light, worked out beforehand and split into four sorts (lamps, fire, tree, moon), so that each can flicker or dim on its own. On top of that, each frame adds his own shadow from the two brightest lights, a shadow map of everything the moon falls on, what the polished floor and the ice reflect, and the haze round every lamp. Shiny things also see a picture of their surroundings, taken once when the place is made.

The last few frames are then laid over each other to smooth the edges, and a lens adds its focus, glow, motion blur and film-like colour. `pace()` in `src/app.js` measures how long frames take and gives up sharpness first, then effects, then hairs, until the page runs smoothly. It remembers where it settled.

## Light and fur

`public/light` holds what takes too long to work out on a phone: the light in each place, and where every hair grows. If you move or add furniture in the living room, its light has to be worked out again, because it is stored corner by corner. The scripts that did it are in `bake/`. They need `gcc` and Python with NumPy and OpenCV.
