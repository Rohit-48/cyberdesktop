# Retro Desk v2

A cozy night-time retro gaming desk, modelled and baked in Blender (fully scripted), brought to life in the
browser with React Three Fiber. The CRT is a working computer: **PIP OS**, with a browser, notepad and music player.

## Run it

```powershell
cd retro-desk-v2/web
npm install        # first time only
npm run dev        # http://localhost:5173 (or the port Vite prints)
```

Production: `npm run build`, then upload `web/dist/` to any static host (`npm run preview` to test locally).

## What you can do

**On the desk** (hover anything for a label)

| Object | Click |
|---|---|
| Monitor | zoom into the computer (PIP OS) |
| Desk lamp | light on / off (room cools and darkens) |
| Neon sign | on / off (flickers on like a real tube) |
| Clock | real local time; toggles 12 / 24 h |
| Headphones | play / pause music |
| Handheld | next track (its screen shows what's playing) |
| Controllers | make Pip jump in the game on the CRT |
| Pip figure | says hi + jumps |
| Floating cubes / clouds | spin / squish |

Drag to look around a little; the scene also leans toward the mouse.

**PIP OS** (Esc or "< Desk" to leave)

- Desktop: drag icons, double-click to open (single tap on touch), right-click for New note / wallpaper (3) /
  Arrange icons / About. Start menu, taskbar with window buttons, music tray, volume popup, calendar + 12/24 h.
- Windows: drag, resize (corner), minimise, maximise (or double-click the title bar), close; focus order.
- **Pip Browser**: tabs (`+`, Ctrl+T, Ctrl+W), back / forward / reload / home, bookmarks bar, address bar that
  takes URLs, bare domains or a search (Wikipedia), built-in `pip://home|about|projects|contact` pages, `↗` to
  open the page in a real tab. Some sites refuse to be embedded in frames - that's the site's choice.
- **Notepad**: notes saved in the browser (localStorage), File New/Open/Save/Save as/Download/Upload,
  Edit Find (Ctrl+F)/time-date/select all, View word-wrap/text size, Ctrl+S, Ctrl+N, status bar.
- **Pip Tunes**: three original chiptune tracks (WebAudio synth), play/pause/stop/prev/next, seek, volume,
  shuffle, repeat (all/one/off), live visualizer, add your own audio files (button or drag & drop).

Edit the portfolio text in `web/src/game/content.ts`.

## Rebuild the 3D assets (Blender 5.3, headless)

```powershell
cd retro-desk-v2/blender
$B = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
& $B -b --factory-startup -P build_scene.py -- 256        # model, materials, lights, Cycles preview
& $B -b --factory-startup -P bake_export.py -- 512 2048    # join, unwrap, bake, verify render, export (~6 min)
& $B -b retro_desk_baked.blend -P check_uvs.py -- 2048     # rasterised UV overlap check
cd export
npx @gltf-transform/cli optimize room.glb room-opt.glb --compress draco `
  --flatten false --join false --instance false --palette false --simplify false --prune-attributes false
cd ../../web; npm run sync-assets
```

The extra gltf-transform flags matter: the defaults merge the named meshes the app needs, simplify geometry and
strip the UVs (the GLB carries no textures, so UVs look "unused").

## Layout

```
blender/  build_scene.py  bake_export.py  check_uvs.py  pixelart.py   (textures/ renders/ export/)
web/src/  App.tsx  main.tsx  index.css
          state/  store.ts  bridge.ts  toast.ts          (no three.js: ships in the first chunk)
          three/  Experience  Room  CRTScreen  Props  DeskHotspots  CameraRig  Effects  interact  sceneRefs
          os/     Desktop  Window  osStore  icons  apps/{Browser, pipPages, Notepad, MusicPlayer}
          audio/  player  tracks  sfx
          game/   sideScroller  sprites  pixelFont  liveTextures  content
          ui/     LoadingScreen  Overlay
```

The previous version is kept untouched in `../retro-desk`.
