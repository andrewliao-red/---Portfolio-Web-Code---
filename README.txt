ANDREW LIAO — PORTFOLIO / FRACTURE V6 INTRO INTEGRATION

INSTALLATION
1. Back up your current portfolio files or commit them to Git.
2. Extract this ZIP.
3. Copy all six site files into the same ROOT directory of the existing website,
   replacing the matching files where prompted.
   - index.html       (updated; new intro overlay and loader reference)
   - style.css        (updated; original styles + the isolated intro styles)
   - script.js        (updated; original site animation timing gated by the intro)
   - projects.json    (unchanged, included for completeness)
   - intro-loader.js  (new; first-visit logic, completion handoff and skip)
   - fracture-intro.html (new; the exact V6 SVG with no replay/fullscreen UI)
4. Keep ALL existing media folders and assets (including portfolio/ and
   sitedecor/). This code-only patch does not contain the website's images,
   videos, fonts, resumes or other existing media. Do not delete them.
5. Test your existing website locally with VS Code Live Server or another
   local HTTP server before deploying. Opening index.html directly via file://
   may prevent the original fetch of projects.json.
6. Deploy the six files with your usual hosting workflow after testing.

FIRST-VISIT SEQUENCE
- Fullscreen FRACTURE V6 plays for 3.975 seconds once it is initialized.
- A 260ms fade-out hands off to the original portfolio intro.
- The original CSS animation clocks are paused until the handoff, including
  menu, hero, divider and company-logo marquee. The headline typewriter waits
  on the same promise; project data is fetched while the animation plays, and
  the original grid/row entrances begin after the handoff.
- Subsequent visits and refreshes skip FRACTURE V6 on the same browser/origin
  (localStorage persistently remembers completion or intentional skipping;
  sessionStorage is also used as a fallback). It is not an account or
  cross-device tracking system.
- The user may click SKIP INTRO or press Escape at any time.
- Reduced-motion visitors skip the new logo intro. If the new intro file is
  unavailable, startup times out or the animation-end event is missing, the
  normal portfolio is released rather than leaving the visitor stuck.
- On portrait/mobile viewports, the 16:9 intro canvas is enlarged and cropped
  horizontally to keep the logo at a comfortably visible size.

REPLAY FOR TESTING
- Open a fresh incognito/private window to simulate a first visit.
- Or open DevTools Console on the portfolio's origin and paste:
    localStorage.removeItem('liaomotion:portfolio-intro:seen');
    sessionStorage.removeItem('liaomotion:portfolio-intro:seen');
    location.reload();
- Test by refreshing after completion; the logo intro should not repeat.
- Test all category filters, project overlays, About, and mobile navigation
  after the original entrance completes.
- To preview the original logo asset alone, open fracture-intro.html over
  your local HTTP server. It plays once; reload to replay.

VALIDATION
The HTML references, original projects JSON, original V6 SVG geometry and
JavaScript syntax were checked. The first visit, repeat visit, skip,
reduced-motion, storage denial, missing iframe, timeout and animation
completion paths were exercised in a simulated DOM/event/timer test.
Live browser rendering and actual hosted-site performance still require
the local/hosting checks above. No changes were published to your live site.
