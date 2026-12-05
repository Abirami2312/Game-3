# Rail Runner — G0271

A browser based rail maintenance driving game built with HTML5 Canvas, CSS and vanilla JavaScript.

## Play

Open `index.html` in a modern browser. Enter any driver name and password at the training terminal. Progress and upgrades are saved in browser local storage. No server or package installation is needed.

## Stages

1. **Training Yard** — Clear weather and no timer; learn to steer, collect kits and finish the route.
2. **Signal Sprint** — Moving blockers and a 75-second deadline.
3. **Storm Tunnels** — Rain, three blockers and a longer shift.
4. **Night Express** — Night visibility, four blockers and the toughest deadline.

Each stage has a route distance, repair kit goal, score and vehicle integrity meter. Hazards slow and damage the cart. Repair kits restore integrity; blue boost pickups grant a speed burst. Consecutive pickups increase the score combo.

## Controls

| Key | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake |
| A / Left | Steer left |
| D / Right | Steer right |
| Shift | Temporary boost |
| Space | Pause or resume |

## Progression

Rail bolts collected during runs are stored on this browser. Spend them on engine upgrades for a higher top speed. The game also stores your personal best, unlocked stage progress and upgrade levels. The sound button controls simple synthesized pickup and collision effects.

## Notes

The login screen is a demo gate only. It accepts any non-empty driver name and password and does not provide authentication. Save data is kept in `localStorage` on the current browser and device.
