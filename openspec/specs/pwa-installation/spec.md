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
- **WHEN** the app is hosted at a domain root or from a subdirectory
- **THEN** manifest `start_url` and `scope` SHALL resolve from the deployed application base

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
