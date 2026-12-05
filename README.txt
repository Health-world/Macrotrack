MacroTrack v1.6: upload all four files after exporting a backup. Barcode detection explicitly tries rotations and overlapping crops; barcode lookup still imports identity only. Food name suggestions can use both sides of packaging, including recognizable food phrases and nearby flavor names. Verify all values. No new paid services. Live iPhone scanner not tested.

MacroTrack v1.5: barcode lookup identifies names and brands only, including barcodes in either photo. It never imports serving or nutrition fields, even from saved foods. Existing saved foods can still be logged directly. Manual identity edits take priority; existing saved food changes require confirmation. Verify all fields. Upload all four update files to your existing repository after exporting a backup. Browser barcode detection, live lookup and iPhone operation are not verified in this test.

MacroTrack v1.4 update: back up your data, upload these four files to the existing GitHub repository, commit, then reopen after deployment. Adds serving-size filtering and alternative text/JSON import using iPhone Live Text or externally extracted food data. Always verify per-serving values. No live iPhone testing performed.
MACROTRACK 1.3 — installation and maintenance

1. Unzip the archive on a computer. Keep all the files together.
2. Visit https://app.netlify.com/drop and upload the extracted folder (index.html must be at its root). Save/claim the project in your account if prompted so you can update the same URL later.
3. Open the resulting HTTPS URL in Safari on iPhone. Use the Share or More menu > Add to Home Screen, enable Open as Web App if offered, then tap Add.
4. Open MacroTrack from the home screen. Go to Goals and enter your actual targets. Choose Grams (manual) or Percent of calories; percentage goals must total 100%, and grams are calculated using 4/4/9. Fiber remains separate. Starting targets are examples (2500 kcal, 200g protein, 250g carbs, 78g fat, 30g fiber), not personalized nutrition advice.
5. Scan a label or manually add a food. Review all scanned fields and confirm the serving size and nutrition facts. Product label recognition is a best guess. The scanner requires internet access to initially load its OCR dependencies; manual logging is designed to work offline after installation and successful caching.
6. Back up regularly: Goals > Export full backup (JSON). Save the backup somewhere safe. CSV is for food diary analysis, not full restoration.

PRIVACY AND UPDATES
Data is stored locally in the browser/web app, not in a cloud account. Photos are processed by the browser OCR engine, which loads scripts/model files from external CDNs; there is no custom server or photo upload endpoint. Local storage can be cleared or lost. Keep backups, especially before deploying an update or moving devices. Do not change the hosting URL when updating. Safari and the installed app may have separate storage: do your logging from the installed icon.

UPGRADING
core.js: data schema, calculations, OCR text parsing, saved-food recommendations.
app.js: interface, actions, storage and health logs.
style.css: design.
manifest.webmanifest and sw.js: install/offline configuration. Increment the service worker cache version on releases; preserve schema compatibility or add a migration in core.js before changing the data model.
Current schema includes version, goals, foods, entries (food snapshots), workouts, supplements and weights. Food edits do not retroactively change logged entries.

LIMITATIONS
First release, not an App Store app. No Apple Health integration, automatic workout calorie calculation, cloud sync, supplement reminders, or food photo recognition beyond label OCR. Exercise calories are manually entered and not credited to food targets. OCR accuracy varies by label/photo; verify results. The core math and sample label parser were tested with Node; UI flows were tested in an inline browser document with simulated storage. Actual iPhone camera, CDN OCR downloads and installed/offline operation remain to be tested after hosting.

V1.1 UPDATE: Export a backup from the installed app first. On GitHub, upload the updated files to the existing repository root and commit to the same branch. Keep the same website URL and storage key. Reopen the app online after deployment. Existing goals stay in grams mode until you choose percentages and save.

V1.2: Upload app.js, core.js, sw.js and README.txt to the existing GitHub repository. Export backup first. Barcode lookup sends only UPC/EAN to Open Food Facts (https://world.openfoodfacts.org/, database ODbL); lookup and barcode photo decoding require internet for external dependencies. Your saved correction takes precedence. Check the printed label before saving. Nutrition photos auto-detect their role; OCR can still misread, especially dual-column labels. Missing values require review; blank fiber saves as zero. Historical diary snapshots are unchanged. No live iPhone or external API test was performed.

V1.3: Upload the same four files. Multi-pass OCR, optional left/right panel focus, conservative product guesses, common OCR substitution handling and calorie/weight discrepancy warnings. Confirm against the package; missing label fields are not filled from online data.
