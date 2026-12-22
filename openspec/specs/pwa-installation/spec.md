# PWA Installation

## Purpose

This specification defines install metadata and platform icons for 640K Enough.

## Requirements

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

### Requirement: GitHub Pages PWA build paths
The production build SHALL keep PWA entry, manifest, icon and Service Worker paths within the configured application base.

#### Scenario: Generated build contains no root-absolute PWA URLs
- **WHEN** a production build is inspected
- **THEN** `index.html`, `manifest.webmanifest`, `sw.js` and the Service Worker registration SHALL contain no PWA URL beginning with `/`

#### Scenario: Required install icons are published
- **WHEN** the production build is inspected
- **THEN** it SHALL contain 192 px and 512 px PNG icons for `any` and `maskable` purposes referenced from the manifest

### Requirement: Platform installation metadata
The application document SHALL expose Android and iOS install metadata.

#### Scenario: Chromium metadata is present
- **WHEN** the application document is loaded
- **THEN** it SHALL include manifest linkage and an application theme color

#### Scenario: Apple metadata is present
- **WHEN** the application document is loaded
- **THEN** it SHALL include Apple mobile web app capability, status-bar style, title, and touch icon metadata

### Requirement: PWA icons
The application SHALL publish pixel-art PWA icons in supported sizes and purposes.

#### Scenario: Installers have standard and maskable icons
- **WHEN** a browser reads PWA icon definitions
- **THEN** the manifest SHALL include 192 px and 512 px icons for `any` and `maskable` purposes

#### Scenario: iOS has an Apple touch icon
- **WHEN** iOS reads Apple installation metadata
- **THEN** the application SHALL provide a 180 px Apple touch icon

### Requirement: Author logo PWA asset path
The title author logo SHALL resolve correctly from the deployed PWA application base.

#### Scenario: GitHub Pages repository subpath
- **WHEN** the PWA is served from a GitHub Pages repository subdirectory
- **THEN** the author logo URL SHALL resolve within that application base

#### Scenario: Production build inspection
- **WHEN** PWA output is inspected
- **THEN** the manifest/start/scope/icon/Service Worker URLs SHALL remain deployment-relative and SHALL NOT rely on origin-root PWA paths
