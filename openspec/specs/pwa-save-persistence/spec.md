# PWA Save Persistence

## Purpose

This specification defines lifecycle save behavior for active runs in the installed PWA.

## Requirements

### Requirement: PWA run save lifecycle
The application SHALL make an active run available for CONTINUE GAME after the
player closes or backgrounds the PWA.

#### Scenario: Periodic save
- **WHEN** an active run is running
- **THEN** the application SHALL save it periodically without requiring a user action

#### Scenario: Page hidden
- **WHEN** the document becomes hidden
- **THEN** the application SHALL synchronously save the active run before the PWA is suspended

#### Scenario: Page leaving
- **WHEN** `pagehide` or `beforeunload` fires
- **THEN** the application SHALL synchronously save the active run

#### Scenario: Purchase save
- **WHEN** the player buys a shop or architecture upgrade
- **THEN** the resulting run and shop state SHALL be saved through the existing purchase flow

#### Scenario: Higher architecture save
- **WHEN** an active run is saved in `cell`, `chip` or `bank`
- **THEN** the save SHALL persist the exact active `architectureTier`
- **AND** CONTINUE GAME SHALL restore that tier with only matching-scale pulses

### Requirement: Offline timestamp preservation
Hidden lifecycle saves SHALL not advance or erase the timestamp used to measure offline time.

#### Scenario: Hide and reopen
- **WHEN** the PWA is hidden and later reopened
- **THEN** offline-away time SHALL use the expected last-visible boundary and SHALL NOT be reset by the hidden save
