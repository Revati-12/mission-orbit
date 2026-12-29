# Mission Orbit: From Earth to Orbit

An animated web simulator that shows how a satellite is launched into orbit, step by step.

**Live demo:** https://revati-12.github.io/mission-orbit/

## What it shows
1. Mission Control and countdown
2. Rocket launch (fire and smoke)
3. Stage separation
4. Reaching orbit
5. Satellite deployment
6. Communication between Earth and satellite

A live telemetry panel shows time, altitude, velocity and the current stage during the flight.

## How to run
Download the project and open `index.html` in a browser.

## Tech
HTML, CSS, JavaScript (no libraries)

## Accessibility
The animation respects the operating system's reduced-motion preference.

## About the data
The telemetry follows the planned flight profile of ISRO's PSLV-C5. Values between the published events are estimated by linear interpolation. Stage 2 to 4 are shown in sped-up time.

## Credits
Concept and mission flow: Revati Kale. Animation code was built with AI assistance (Claude). Images are used for learning purposes.
