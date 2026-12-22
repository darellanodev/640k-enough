# Offline App Assets

## Purpose

This specification defines offline application shell caching and PWA update behavior.

## Requirements

### Requirement: Offline application shell
The PWA SHALL precache application assets needed to start and render after the first successful visit.

#### Scenario: Initial online visit primes the cache
- **WHEN** the application loads successfully for the first time and the PWA precache completes
- **THEN** the application HTML, built JavaScript and CSS, bundled font, and PWA icons SHALL be available for offline startup

#### Scenario: Installed app starts offline
- **WHEN** the installed application is opened without network connectivity
- **THEN** it SHALL start from the precached application shell

### Requirement: Relative PWA output
PWA output SHALL respect the configured relative Vite base.

#### Scenario: Root deployment
- **WHEN** the build is served from a domain root
- **THEN** manifest, Service Worker, icon, and application asset URLs SHALL resolve without root-only path assumptions

#### Scenario: Subdirectory deployment
- **WHEN** the build is served from a subdirectory
- **THEN** manifest, Service Worker, icon, and application asset URLs SHALL resolve relative to that deployment base

### Requirement: Clean PWA updates
PWA updates SHALL not remove or rewrite game save data.

#### Scenario: New application build activates
- **WHEN** a new build supplies updated application assets
- **THEN** the PWA SHALL activate the update using its generated update behavior without clearing `localStorage` game saves

### Requirement: Build output
The production build SHALL contain installable PWA output.

#### Scenario: Distribution output is inspectable
- **WHEN** `pnpm build` completes
- **THEN** `dist/` SHALL contain the web manifest, PWA icons, and generated Service Worker output

### Requirement: Author logo offline asset
The deployed author logo SHALL be available in the PWA precache.

#### Scenario: Offline title screen
- **WHEN** the installed PWA starts offline
- **THEN** the author logo SHALL be available from the precache when present
