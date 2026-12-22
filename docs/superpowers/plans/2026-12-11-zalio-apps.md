# Zalio app additions

**Goal:** Add the two requested mobile products to the existing portfolio and make their engineering work reviewable by employers.

**Scope:** Preserve the current design. Add a mobile showcase after the hero, app records in the project collection, and individual case studies. Use supplied store screenshots for Zalio and saved simulator QA with test data for Train. Preserve the supplied Play URL; only link Train stores once actual listing URLs are supplied. Broader visual redesign remains optional and is not part of this implementation.

**Approach:** Reuse the React/Vite project, semantic theme tokens, existing project records, and case-study route system. One shared app data file owns descriptions, screenshots and links. A small gallery uses ordinary buttons with selected state and a recoverable image failure. No new dependencies.

**Verification:** App records have local image assets, working route metadata and case-study coverage. Browser checks cover screenshot selection, keyboard access, failed images, both themes and mobile overflow. Run the existing test suite and production build. The independent résumé task produces rendered PDF and editable DOCX and updates the existing résumé download.

- [x] Add app records and source-labelled optimized screenshots; verify with data and route tests.
- [x] Add responsive galleries, homepage and project-list integration; verify browser interactions and failure state.
- [x] Run tests/build, review the diff and deliver local changes and résumé files.

Release verification: live App Store Connect shows Train 1.0 Waiting for Review; Play Console shows Production Inactive and Internal testing Active. No public Train download links are advertised. Zalio’s supplied Google Play URL opens in the signed-in browser.
