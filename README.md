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

- `src/app.js` is the loop and what a tap means. `src/eye.js` is the camera: it swings round behind him, looks a second ahead along the way he is going, keeps clear of walls with feelers to both sides, and looks through greenery, which makes way for it.
- `src/body.js`, `cat.js`, `rig.js`, `mover.js` and `charm.js` are the cat: his shape, his coat, his bones, how he walks, and what happens when you pet him.
- `src/room.js`, `cozy.js`, `homely.js` and `house.js` are the living room, `seat.js` is his place at the window, `wool.js` is the rug, tuft by tuft, and `fire.js` is the fire. `areas_house.js` is everything he can get into there.
- `src/hub.js`, `small.js`, `small2.js`, `yard.js` and `term.js` are the other places. `ending.js` is what they find when they come downstairs.
- `src/night.js` and `sky.js` are the sky out of doors: the Milky Way, the stars, the moon and the northern lights, which are followed sheet by sheet along every line of sight. `spruce.js` grows a tree, finger by finger, with a long pillow of snow along every bough, and `grove.js` draws many of them, each only as well as it can be seen. `snow.js` is how snow lies, how it sparkles, and what a paw leaves in it.
- `src/guide.js` is the gold paw, the dots and the tips.
- `src/solid.js` and `nav.js` keep him from walking through things. `nav.js` finds the way (on foot if it can, with a leap if it must) and works most of it out ahead of time, so that a tap never stops the picture. `fit()` in `app.js` settles his body against whatever he touches, all contacts at once.
- `src/gfx.js` is the picture: light, shade, reflections, lens and colour. `src/paint.js` paints the boards, the rug and the fine grain that everything else shares.

## How the picture is made

**Light.** In the living room the fire, the two lamps and the moon are followed live, and each throws real shadows: `casts()` in `src/housescene.js` takes the pictures those shadows are read from, one at a time, and `tick()` takes them again when something big moves. What bounces off the walls, and the glow of the tree, is worked out beforehand and stored in `public/light`. The other places use stored light, with a live shadow map for the moon or the main lamp.

**Fur.** `COMB` in `src/cat.js` works out every lock of hair once a frame: how it was groomed, which tuft it leans into, how it sways, and what light reaches it. Then each lock is drawn as a wisp of finer hairs. How big a tuft is depends on where on him it grows: broad on the chest and tail, small on the legs, smallest on his face.

**Sharpness.** Each frame is drawn smaller than the screen and looks a hair's breadth aside from the last. The frames are then put together into one picture at the screen's own resolution (`taa` in `src/gfx.js`). Every lock says how far it has moved, so he stays sharp while he walks. A lens adds focus, glow, motion blur and film-like colour.

**Pace.** `pace()` in `src/app.js` measures what a frame really costs the graphics chip and steps through seven levels: sharpness first, then effects, then hairs. It only climbs when there is room to spare, the change carries the picture over so that it cannot be seen, and it remembers where it settled.

## How it gets onto a phone

A phone that is handed too much work in one go does not get slow, it stops. So nothing here is ever asked for all at once:

- Surfaces that differ only in colour and grain share one program (`families()` in `src/gfx.js`), so there are about 50 programs to get ready, where there were 97.
- First only what can be seen from the window where he sleeps. The rest of the house is got ready while he sleeps, one thing at a time, and whatever is missing when the tree comes in is waited for in the dark.
- The shadows are read from 19 small pictures (one for the moon, six for each of three lamps). They are taken one to a frame, and again only when something big has come, gone or fallen over. The hands of the clock do not count.
- Everything is drawn onto the same sort of sheet, so that no material has to be got ready twice.
- After each piece of work the page waits until the chip has really done it.
- The page writes down where it is (`src/load.js`). If a visit stops dead, the next one asks for less, and says where it stopped. If the picture is taken away while it is being put together, the page tries again with less by itself, and after three times it offers the film.

## How it stays smooth

- Everything in the living room that never moves is drawn as a few large pieces, cut into blocks, and a block that is not in the picture is left out (`fuse()` in `src/gfx.js`).
- What lies outside costs nothing until the window is in the picture, and then only the trees that can be seen through it are drawn (`glimpse()` in `src/housescene.js`).
- The rug's wool is only there in front of the lens. It moves along with whoever looks, a whole tuft at a time.
- Before the first picture is shown, `gauge()` in `src/app.js` times a few frames and picks the level to start at.

## How he moves

`src/mover.js` follows what animators say about cats. His head stays level while his body works under it. His shoulder blades rise. His ears turn first, then his eyes, then his head. His tail hears about everything last. Before a big jump he crouches and wiggles.

## Light and fur

`public/light` holds what takes too long to work out on a phone: the light in each place, and where every hair grows. If you move or add furniture in the living room, its light has to be worked out again, because it is stored corner by corner. The scripts that did it are in `bake/`. They need `gcc` and Python with NumPy and OpenCV.
