# Fjernstyret
Kør en fjernstyret buggy gennem en kæmpestor julestue: over bogramper, under sofabordet, hen over blyanter og forbi juletræet. Tre omgange mod tre modstandere.

**Spil:** https://seranodk.github.io/fjernstyret/

## Sådan spiller du
- **Mobil:** joystick nederst til venstre, gas og bremse til højre, lynet er turbo
- **Tastatur:** piletaster kører, Mellemrum er turbo, Esc er pause
- Saml de grønne batterier: de lader turboen op. Lange hop giver også lidt strøm

## Version 0.1
- Første bane: Julestuen (357 enheder lang, cirka 17-20 sekunder pr. omgang)
- Bil: buggy i seks farver. Modstandere: Bølge (buggy), Natravn (driftbil) og Basse (monstertruck)
- Hvert hjul fjedrer for sig, bilen duver ved gas og bremse og krænger i sving
- Byggeklodser, der kan køres omkuld (rigtig fysik)
- Lyset i stuen er beregnet på forhånd i Blender, og lakgulvet spejler rummet
- Grafikken skruer selv ned, hvis telefonen ikke kan følge med
- Rigtige optagede lyde (CC0, se `lyde/CREDITS.md`)

## Filer
- `index.html` – menu, knapper og udseende
- `spil.js` – selve spillet: bane, fysik, modstandere, kamera og lyd
- `data.js` – 3D-modeller, billeder og lyde pakket som tekst
- `motor.js` – bibliotekerne three.js og cannon-es (begge MIT-licens)
- `kilde/` – Blender-scripts, der laver modeller, lys og `data.js`
