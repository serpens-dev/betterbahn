# Migration Checklist TypeScript Stuff Config etc.

Important to use a different branch, just create a typescript branch so the JS people can continue working in JS (Lukas why did you go with JS in the big 25 💔)

- [x] Create and configure `tsconfig.json`
- [x] Install TypeScript dependencies (`typescript`, `@types/react`, `@types/node`)
- [x] Rename all `.js` files to `.ts`
- [x] Rename all React components from `.js` to `.tsx`
- [x] Enable `noImplicitAny` in `tsconfig` and fix first errors
- [ ] Set up ESLint for TypeScript (`@typescript-eslint/parser`)
- [ ] Adapt Prettier configuration for TypeScript
- [x] Create central `types.ts` file
- [x] Define `journey` type (based on db-api or so)
- [x] Define `leg` type
- [x] Define `price` type
- [x] Define `station` type
- [x] Define `stopover` type
- [x] `journeys/route`: Type request parameters (`searchParams`)
- [x] `journeys/route`: Type `client.journeys` response with `journey[]`
- [x] `parse-url/route`: Type request body (`url`)
- [x] `parse-url/route`: Define `journeyDetails` object as type
- [x] `split-journey/route`: Type request body (`originalJourney` etc.)
- [x] `split-journey/route`: Type `splitPoints` array
- [x] `split-journey/route`: Type `queryOptions` object
- [x] `split-journey/route`: Define `splitOptions` response array as type
- [x] Define streaming events (`progress`, `complete`, `error`) as types
- [x] `utils/apiCounter`: Type all function signatures
- [x] `utils/createUrl`: Type parameters for `createDBSearchUrl` etc.
- [x] `utils/journeyUtils`: Add `journey` types to `formatTime`, `formatDuration` etc.
- [x] `utils/pricingUtils`: Add `leg` type to `isRegionalTrain` etc.
- [x] `utils/journeyPricingUtils`: Type `calculateJourneyPricing`
- [x] `utils/deutschlandTicketUtils`: Consistently type all functions
- [x] Type all `useState` hooks (e.g. `useState<journey[] | null>`)
- [x] `searchForm`: Type `formData` state
- [x] `journeyResults`: Type props (`journeys`, `onJourneySelect`)
- [x] `journeyCard`: Type props (`journey`, `isSelected`)
- [x] `splitOptions`: Type props (especially the complex `splitOptions` array)
- [x] `originalJourneyCard`: Type props (`extractedData`, `selectedJourney`)
- [x] `discount/page`: Type all states and handlers
- [x] Correctly type all event handlers (`React.FormEvent`, `React.MouseEvent`)
- [x] Type smaller components (`hero`, `footer`, `navbar`) with `React.FC`

## Nevermind, this also came up "additionally"
- [x] Vitest testing framework setup with `vitest.config.ts` and `test-setup.ts`
- [x] Install @testing-library deps for component testing
- [ ] Install @vitest/ui for nice test UI
- [x] Configure jsdom env for DOM testing
- [x] Install TS ESLint deps
- [x] All .getTime() fixes for date arithmetic (TS strict mode)
- [x] Comprehensive error handling with proper typing
- [x] React import fixes for all components
- [x] Array typing fixes (never[] -> proper types)
- [x] Null safety improvements with optional chaining and null checks
- [x] Define component prop interfaces
- [x] Form data interface for searchform typing
- [x] Progress info typing for streaming responses
- [x] Status enums and constants properly typed
- [x] Debugging improvements in parse-url route for vbid urls (however that came up)

## Uhh, now comes the fun part, refactoring and stuff (if I'm not done PLEASE someone else take over)

- [x] Rebuild `puppeteer` logic in `parse-url` as "last resort" after regex attempt (reverted due to issues)
- [x] API endpoints: Make error handling more robust with `Promise.allSettled`
- [x] Define unified error format for all API routes
- [ ] Rethink frontend state management (context API or zustand/jotai instead of many `useState`)
- [x] Extract magic strings (e.g. `"loading"`, `"done"`) into enums or constants objects
- [x] Split complex logic in API routes into smaller helper functions
- [x] Pack duplicated code in `journeys/route` (filtering) into a function
- [x] Make `apiCounter` more robust (against race conditions)
- [x] Replace all `console.log` with a structured logging system
- [x] Remove dependency on `child_process` if possible

## Testing stuff, not sure if really necessary but actually yes, then you just need to run npm test and not be paranoid idk

- [x] Set up testing framework (vitest or jest + react testing library) but I think vitest is better tbh, maybe because I haven't worked much with jest
- [x] Write unit test for `formatPrice` (formatTime and formatDuration done)
- [x] Write unit test for `formatDuration`
- [x] Write unit test for `calculateJourneyPricing`
- [x] Write unit test for `isLegCoveredByDeutschlandTicket`
- [ ] Test API routes with mocking (`/api/journeys`) (consciously skipped, I don't dare write testing for this, no nerves for it right now. TODO: still needs to be done)
- [x] Component test for `searchForm` (input and submit)
- [x] Component test for `journeyResults` (display of results)
- [x] Tests for other things: logger, pricingUtils, deutschlandTicketUtils tests created

## Features that could be added, nice to have (I won't get this done in 2 days 🥀)

- [ ] Add loading indicator for URL parsing in frontend
- [ ] Implement support for round trips
- [ ] Add support for multiple travelers (adults, children)
- [ ] Cache results client-side (SWR or React Query)
- [ ] Store history of recent searches in `localStorage`
- [ ] Implement dark mode for the UI
- [ ] Improve responsiveness of result view on mobile devices
- [ ] Option to save a connection as favorite
- [ ] Offer direct search for stations (without URL parsing) as alternative
- [ ] Visual representation of split route on a map (e.g. with Leaflet)

## Deployment and stuff

- [ ] Optimize `Dockerfile` (improve caching of `node_modules`) 
- [ ] Extract all configuration values (e.g. timeouts, batch-sizes) into environment variables (not really important, maybe if you want to set this up on a server)
- [ ] Set up CI/CD pipeline (GitHub Actions) for linter and tests (tests set up but no real CI/CD pipeline)
- [ ] Set up automated build and deployment on push to `main` (no idea what for tbh)
- [ ] Extend `CONTRIBUTE.md` with info about types and code style
- [ ] Add JSDoc comments for all public functions and type definitions (partially already in, but will be completed)