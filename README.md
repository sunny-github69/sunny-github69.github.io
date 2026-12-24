# sunny-github69.github.io

My portfolio: experience, skills and projects on one page. Some topics have a small working demo that opens in a
window when you press "See it work".

Live at https://sunny-github69.github.io/

## Files

| File | What it holds |
|---|---|
| `index.html` | All the text and links, the demo window, and the small script that speaks while the page loads |
| `style.css` | Colours, type and layout |
| `robot.js` | The guide robot: how it looks, moves and flies |
| `globe.js` | The globe behind the robot |
| `defence.js` | The AI security demo: eight attacks and the guards that stop them |
| `stories.js` | Three demos told step by step (AI log analyst, RAG engine, code review) and three small scenes for the page (QuickCorrect, toolkit, platform) |
| `map.js` | The skills map: which skills went into which work |
| `look.js` | How the demos are drawn: the room, the 3D machines, the cables and the light |
| `demos.js` | The demos, the tour and the page effects, no libraries |
| `img/` | MeetingNotes screenshots and the link preview image |

## Run it locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173. There is no build step.

## Add or change a demo

Demos live in the `demos` object in `demos.js`. Open one from the page with `<button data-demo="key">`.

The demos told step by step live in `stories.js`. Each has a list of steps with a `name` for the button, a `say` line that
appears under the scene, and `takes`, its length in seconds. The scene is drawn only from the time in the story, so a
visitor can press any step to jump to it. After changing `takes`, update the same stop in `TOUR` too.

The eight attacks live in `ATTACKS` in `defence.js`: the text of the attack, the path it takes, the guard that stops it,
and what happens with the defences off. Add `data-attack="key"` to a button to start one.

While something a button started is still going on, the button turns blue and fills up, then goes back to normal by itself.
In `demos.js`, `track(button, done)` does that, where `done()` says how far it is from 0 to 1. For an attack it is a time
instead: `takes` in `ATTACKS`, in seconds, with the defences on and off.

## The small demos on the cards

Any element with `data-peek="key"` shows that demo small. It is the real demo, not a recording: there is one engine, so one
card plays at a time. The card under the pointer or with the keyboard focus plays first, otherwise the cards on screen take
turns. `SHOWS` in `demos.js` says how long a card plays, what happens in it and when, and which second is its still picture.
On phones two demo cards sit beside each other, without their text. `room` is for a demo that needs more width there.
Cards only play while they are on screen and no demo is open. With reduced motion there are only still pictures, and if the
scripts do not load, the line icons are shown instead.

QuickCorrect, the multi-agent toolkit and the platform in the experience section have a scene in `stories.js` too, but no
window of their own. While the platform is built up, the line with the same `data-step` in the list beside it lights up.

The picture beside the AI security list runs one attack after another with the defences on. Pointing at an attack, or
moving the keyboard focus to it, plays that one. The line under the picture is what the demo would say in its window.

## The skills map

Each piece of work is a button with `data-work="key"`. Each skill lists the work it was really used in with
`data-in="key key"`; leave it empty when none of the work shown used it. `map.js` lights up the skills and draws the wires.

## Slow connections

The `boot` script in the head of `index.html` speaks for the robot until its code has arrived. If the design is late, a
small robot fills the screen and says so. If only the scripts are late, the page can be read and the robot explains in its
bubble. A button pressed too early is remembered and starts by itself. If something fails, the visitor can try again. After
loading, the robot also says when the visitor goes offline or comes back.

The stylesheet link sits in the body, after that small robot, because browsers paint what comes before it.

The links to `style.css` and the scripts end in `?v=5`. Raise the number when you change any of these files, so nobody
gets a new page with old files from the cache.

## The guided tour

The robot on the front page runs `TOUR` in `demos.js`: for each demo, a list of beats that say when to speak, what to
say, which control to fly to and press, and which mood to show. The order of `TOUR` is the order of the stops, AI
security first, and the robot presses with its left and right hand in turn. Its lines are written in advance, no model is called.

The timeline above each demo shows how far the tour is. Each stop has `takes`, its length in seconds. After changing the
beats of a stop, time it once and update `takes`, or the clock will be off.

When the page opens, the robot flies in, waves, says who it is and points at the tour button (`welcome()` in `demos.js`).
With reduced motion turned on, it only shows the invitation.

On the front page it stays awake while the visitor is active and dozes off after five quiet seconds.

Further down, a small copy waits in the corner. It says one line per section, once (`LINES` in `demos.js`), and starts the
tour when pressed. The visitor can hide it, and it stays away until the tab is closed.

## Publish

GitHub Pages serves the root of the `main` branch, so a push to `main` updates the site.

## Notes

- Nothing is simulated until the cards come near the screen or a demo is opened, and it stops when they are out of view.
- The round button in the header stops everything that moves by itself.
- With reduced motion turned on, demos start paused, and the robot, the globe and the scroll effects stay still.
- The AI log analyst, RAG engine, QuickCorrect, toolkit and platform scenes are scripted examples with made-up data. The code review demo retells a real
  pull request on MeetingNotes. The capacity numbers in the system design demo are illustrative. The AI security
  demo is scripted too, and nothing real is attacked. No demo calls a live service.
