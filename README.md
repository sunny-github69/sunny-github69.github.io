# sunny-github69.github.io

My portfolio: experience, skills and projects on one page. Some topics have a small working demo that opens in a
window when you press "See it work".

Live at https://sunny-github69.github.io/

## Files

| File | What it holds |
|---|---|
| `index.html` | All the text and links, and the demo window |
| `style.css` | Colours, type and layout |
| `robot.js` | The guide robot: how it looks, moves and flies |
| `globe.js` | The globe behind the robot |
| `defence.js` | The AI security demo: eight attacks and the guards that stop them |
| `look.js` | How the demos are drawn: the room, the 3D machines, the cables and the light |
| `demos.js` | The demos, the tour and the page effects, no libraries |
| `img/` | MeetingNotes screenshots and the link preview image |

## Run it locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173. There is no build step.

## Add or change a demo

Demos live in the `demos` object in `demos.js`. A step-by-step demo only needs a title, a text and a list of steps.
Open it from the page with `<button data-demo="key">`.

The eight attacks live in `ATTACKS` in `defence.js`: the text of the attack, the path it takes, the guard that stops it,
and what happens with the defences off. Add `data-attack="key"` to a button to start one.

## The guided tour

The robot on the front page runs `TOUR` in `demos.js`: for each demo, a list of beats that say when to speak, what to
say, which control to fly to and press, and which mood to show. The order of `TOUR` is the order of the stops, AI
security first, and the robot presses with its left and right hand in turn. Its lines are written in advance, no model is called.

The timeline above each demo shows how far the tour is. Each stop has `takes`, its length in seconds. After changing the
beats of a stop, time it once and update `takes`, or the clock will be off.

When the page opens, the robot flies in, waves, says who it is and points at the tour button (`welcome()` in `demos.js`).
With reduced motion turned on, it only shows the invitation.

On the front page it stays awake while the visitor is active and dozes off after five quiet seconds.

## Publish

GitHub Pages serves the root of the `main` branch, so a push to `main` updates the site.

## Notes

- Nothing is simulated until a demo is opened, and it stops when the window closes.
- The round button in the header stops everything that moves by itself.
- With reduced motion turned on, demos start paused, and the robot, the globe and the scroll effects stay still.
- The AI log analyst and RAG engine demos are scripted examples with made-up data. The code review demo retells a real
  pull request on MeetingNotes. The capacity numbers in the system design demo are illustrative. The AI security
  demo is scripted too, and nothing real is attacked. No demo calls a live service.
