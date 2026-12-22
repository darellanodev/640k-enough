## MODIFIED Requirements

### Requirement: Installed application manifest
The application SHALL provide a Web App Manifest identifying 640K Enough and using standalone display.

#### Scenario: Manifest identifies installed app
- **WHEN** a browser requests the application's PWA manifest
- **THEN** the manifest SHALL name the app "640K Enough", use "640K Enough" as the short name, and use `standalone` display

#### Scenario: Manifest uses application-relative navigation
- **WHEN** the app is hosted at a domain root or from a GitHub Pages repository subdirectory
- **THEN** manifest `start_url` and `scope` SHALL resolve from the deployed application base and SHALL NOT require an origin-root absolute path

#### Scenario: Manifest and Service Worker assets stay in the application base
- **WHEN** the PWA is installed or started from a repository subpath
- **THEN** manifest linkage, icon URLs and Service Worker registration SHALL resolve from the deployed application base

## ADDED Requirements

### Requirement: GitHub Pages PWA build paths
The production build SHALL keep PWA entry, manifest, icon and Service Worker paths within the configured application base.

#### Scenario: Generated build contains no root-absolute PWA URLs
- **WHEN** a production build is inspected
- **THEN** `index.html`, `manifest.webmanifest`, `sw.js` and the Service Worker registration SHALL contain no PWA URL beginning with `/`

#### Scenario: Required install icons are published
- **WHEN** the production build is inspected
- **THEN** it SHALL contain 192 px and 512 px PNG icons for `any` and `maskable` purposes referenced from the manifest
