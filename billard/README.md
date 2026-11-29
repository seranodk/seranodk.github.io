# Billard
Pool med rigtig kuglefysik, set oppefra på en stående telefon.

**Spil:** https://seranodk.github.io/billard/

## Version 0.7
- "Vælg et unikt brugernavn": navnet tjekkes, så to spillere ikke kan have det samme
- Fælles topliste for alle spillere, når databasen er sat op (se nedenfor) – ellers gemmes den på telefonen

## Fælles topliste og unikke navne
GitHub Pages kan kun vise filer, ikke gemme noget, så listen ligger i en gratis Firebase-database:
1. Gå til https://console.firebase.google.com og opret et projekt, fx "billard" (Google Analytics kan slås fra)
2. Vælg Build → Realtime Database → Create database, vælg en region i Europa og "Start in locked mode"
3. Under fanen Rules indsætter du indholdet af `firebase-rules.json` og trykker Publish
4. Kopiér databasens adresse øverst på fanen Data, fx `https://billard-xxxxx-default-rtdb.europe-west1.firebasedatabase.app`
5. Sæt adressen ind i `ONLINE_URL` øverst i `index.html` og push

Reglerne gør, at alle kan læse listen, et navn kan kun tages én gang, og en score kan kun tilføjes under et navn, telefonen selv har taget. Ingen kan ændre eller slette en score. Der er intet login, så en snyder kan stadig sende et falsk antal stød.

## Version 0.6
- Vælg dit navn, første gang du starter spillet (kan skiftes i menuen)
- Ny Rekord-jagt: ryd bordet på så få stød som muligt – køballen i lommen giver et strafstød
- Topliste med de 10 bedste for både 8-ball og 9-ball, med navn og dato
- Stød-tæller og rekord øverst under spillet
- Ved 2 spillere skriver man navn på spiller 2
- "Start forfra" i pausemenuen

## Version 0.5
- Mindre scoreboard og lavere kontrolpanel
- Bordet er markant større og fylder næsten hele skærmen

## Version 0.4
- Tydeligere kugler: de halve har altid hvid top og bund med striben på tværs, de hele er helt farvede, og køballen er ren hvid med lyst skær
- Mørk kant om alle kugler og større tal

## Version 0.3
- Ny Klubhus-grafik: bord i egetræ med årer, perlemors-diamanter, messingringe om lommerne og tre lamper der kaster lys på klædet
- Kuglerne spejler alle tre lamper, og klædets farve ses svagt i undersiden
- Vælg klæde: grøn, blå eller vinrød
- Score-bjælke som i TV med stilling ("først til 3") når I er to
- Bordet vipper svagt som et TV-kamera, mens kuglerne ruller

## Version 0.2
- Rettet: spillet frøs, når en kamp var slut
- Kuglerne er nu rigtige 3D-kugler, hvor tal og striber ruller med
- Køen støder synligt frem og følger igennem
- Kugler glider ned i lommen, små lysringe ved hårde stød, fart-slør og konfetti ved sejr
- Mindre følsom sigte: træk rundt om køballen drejer roligt, fin-strimlen er mere præcis
- Køballen lægges aldrig i en lomme efter en fejl

## Version 0.1
- 8-ball og 9-ball med regler for fejl og fri kugle
- Mod computeren (Let/Normal/Svær), 2 spillere eller træning
- Sigt ved at trække på bordet, finjustér på strimlen, træk kraft-bjælken og slip
- Effekt: følge-, træk- og sideskrue på køballen
- Sigtelinje med spøgelseskugle og retning for begge kugler
- Rigtige lyde (se lyde/CREDITS.md)
