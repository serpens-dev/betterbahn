# migration checklist typescript stuff config bla bla glaub sowieso nur intern oder sollte ich das mitcommiten? ja doch damit mans nachvollziehen kann nvm

wichtig wär andere branch zu nutzen einfach einen typescript branch damit die js kranken weiterhin in js arbeiten können (Lukas wieso hast du im großen 25 zu js gegriffen 💔)

- [x] `tsconfig.json` anlegen und konfigurieren
- [x] typescript-abhängigkeiten installieren (`typescript`, `@types/react`, `@types/node`)
- [x] alle `.js`-dateien in `.ts` umbenennen
- [x] alle react-komponenten von `.js` in `.tsx` umbenennen
- [x] `noImplicitAny` in `tsconfig` aktivieren und erste fehler beheben
- [ ] eslint für typescript einrichten (`@typescript-eslint/parser`)
- [ ] prettier-konfiguration für typescript anpassen
- [x] zentrale `types.ts` datei anlegen
- [x] `journey`-typ definieren (basierend auf der db-api oder so)
- [x] `leg`-typ definieren
- [x] `price`-typ definieren
- [x] `station`-typ definieren
- [x] `stopover`-typ definieren
- [x] `journeys/route`: request-parameter (`searchParams`) typsieren
- [x] `journeys/route`: `client.journeys`-antwort mit `journey[]` typsieren
- [x] `parse-url/route`: request-body (`url`) typsieren
- [x] `parse-url/route`: `journeyDetails`-objekt als typ definieren
- [x] `split-journey/route`: request-body typsieren (`originalJourney` etc.)
- [x] `split-journey/route`: `splitPoints`-array typsieren
- [x] `split-journey/route`: `queryOptions`-objekt typsieren
- [x] `split-journey/route`: `splitOptions`-antwort-array als typ definieren
- [x] streaming-events (`progress`, `complete`, `error`) als typen definieren
- [x] `utils/apiCounter`: alle funktionssignaturen typsieren
- [x] `utils/createUrl`: parameter für `createDBSearchUrl` etc. typsieren
- [x] `utils/journeyUtils`: `formatTime`, `formatDuration` etc. mit `journey`-typen versehen
- [x] `utils/pricingUtils`: `isRegionalTrain` etc. mit `leg`-typ versehen
- [x] `utils/journeyPricingUtils`: `calculateJourneyPricing` typsieren
- [x] `utils/deutschlandTicketUtils`: alle funktionen konsequent typsieren
- [x] alle `useState`-hooks typsieren (z.b. `useState<journey[] | null>`)
- [x] `searchForm`: `formData` state typsieren
- [x] `journeyResults`: props typsieren (`journeys`, `onJourneySelect`)
- [x] `journeyCard`: props typsieren (`journey`, `isSelected`)
- [x] `splitOptions`: props typsieren (besonders das komplexe `splitOptions`-array)
- [x] `originalJourneyCard`: props (`extractedData`, `selectedJourney`) typsieren
- [x] `discount/page`: alle states und handler typsieren
- [x] alle event-handler korrekt typsieren (`react.formEvent`, `react.mouseEvent`)
- [x] kleinere komponenten (`hero`, `footer`, `navbar`) mit `react.fc` typsieren

## nevermind das kam auch noch zusätzlich hinzu
- [x] vitest testing framework setup mit `vitest.config.ts` und `test-setup.ts`
- [x] @testing-library dependencies installiert für component testing
- [x] @vitest/ui installiert für schöne test ui
- [x] jsdom environment für dom testing konfiguriert
- [x] typescript-eslint dependencies installiert (parser + eslint-plugin)
- [x] alle .getTime() fixes für date arithmetic (typescript strict mode)
- [x] comprehensive error handling mit proper typing
- [x] react import fixes für alle components (tsx modules)
- [x] array typing fixes (never[] -> proper types)
- [x] null safety improvements mit optional chaining und null checks
- [x] component prop interfaces definiert (JourneyCardProps, etc.)
- [x] form data interface für searchform typing
- [x] progress info typing für streaming responses
- [x] status enums und constants properly typed
- [x] debugging improvements in parse-url route für vbid urls(wie auch immer das aufgetaucht ist)

## uhh, jetzt kommt der spaßige teil, refactoring und so(wenn ich nicht fertig bin BITTE übernimmt das wer anders)

- [x] `puppeteer`-logik in `parse-url` als "letzte rettung" umbauen, nach regex-versuch (wieder zurückgebaut wegen Problemen)
- [x] api-endpunkte: fehlerbehandlung mit `promise.allSettled` robuster machen
- [x] einheitliches fehlerformat für alle api-routen definieren
- [ ] frontend-state-management überdenken (context api oder zustand/jotai statt vieler `useState`)
- [x] magische strings (z.b. `"loading"`, `"done"`) in enums oder konstanten-objekte auslagern
- [x] komplexe logik in api-routen in kleinere helper-funktionen aufteilen
- [x] duplizierten code in `journeys/route` (filterung) in eine funktion packen
- [x] `apiCounter` robuster machen (gegen race conditions)
- [x] alle `console.log` durch ein strukturiertes logging-system ersetzen (pino, winston)
- [x] abhängigkeit von `child_process` entfernen, falls möglich

## testing zeug ka ob das wirklich nötig ist aber eigentlich schon dann müsst man nur npm test ausführen und nicht paranoid sein idk

- [x] testing-framework einrichten (vitest oder jest + react testing library) aber besser finde ich vitest tbh ka vllt weil ich wenig mit jest gearbeitet habe
- [x] unit-test für `formatPrice` schreiben (formatTime und formatDuration gemacht)
- [x] unit-test für `formatDuration` schreiben
- [x] unit-test für `calculateJourneyPricing` schreiben
- [x] unit-test für `isLegCoveredByDeutschlandTicket` schreiben
- [ ] api-routen mit mocking testen (`/api/journeys`) (bewusst ausgelassen, ich traue mich NICHT dafür testing zu schreiben hab dafür keinen nerv gerade. TODO: muss noch gemacht werden)
- [x] komponenten-test für `searchForm` (eingabe und submit)
- [x] komponenten-test für `journeyResults` (darstellung der ergebnisse)
- [x] tests für weitere sachen: logger, pricingUtils, deutschlandTicketUtils tests erstellt

## features die man so hinzufügen könnte nice to have(ich werd das NICHT in 2 tagen hinkriegen 🥀)

- [ ] lade-indikator für url-parsing im frontend hinzufügen
- [ ] unterstützung für hin- und rückfahrt implementieren
- [ ] unterstützung für mehrere reisende (erwachsene, kinder) hinzufügen
- [ ] ergebnisse clientseitig cachen (swr oder react query)
- [ ] historie der letzten suchen im `localStorage` speichern
- [ ] dark mode für die ui implementieren
- [ ] responsiveness der ergebnis-ansicht auf mobilgeräten verbessern
- [ ] möglichkeit, eine verbindung als favorit zu speichern
- [ ] direkte suche nach bahnhöfen (ohne url-parsing) als alternative anbieten
- [ ] visuelle darstellung der split-strecke auf einer karte (z.b. mit leaflet)

## deployment und so

- [ ] `dockerfile` optimieren (caching von `node_modules` verbessern)(wofür gibts eigentlich ein dockerfile? wir nutzen doch keine container das läuft doch sowieso nur lokal eigentlich)
- [ ] alle konfigurationswerte (z.b. timeouts, batch-sizes) in environment-variablen auslagern(eigentlich nicht wirklich wichtig vllt wenn man das auf nem server setzen will)
- [ ] ci/cd-pipeline (github actions) für linter und tests einrichten(tests eingerichtet aber keine richtige ci/cd pipeline)
- [ ] automatisierten build und deployment bei push auf `main` einrichten(keine ahnung wofür tbh)
- [ ] `contribute.md` um infos zu typen und code-stil erweitern
- [ ] jsdoc-kommentare für alle öffentlichen funktionen und typ-definitionen hinzufügen(teilweise paar schon drin, wird aber erledigt)