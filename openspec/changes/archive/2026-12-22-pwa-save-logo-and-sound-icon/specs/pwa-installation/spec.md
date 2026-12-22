## ADDED Requirements

### Requirement: Author logo PWA asset path
The title author logo SHALL resolve correctly from the deployed PWA application base.

#### Scenario: GitHub Pages repository subpath
- **WHEN** the PWA is served from a GitHub Pages repository subdirectory
- **THEN** the author logo URL SHALL resolve within that application base

#### Scenario: Production build inspection
- **WHEN** PWA output is inspected
- **THEN** the manifest/start/scope/icon/Service Worker URLs SHALL remain deployment-relative and SHALL NOT rely on origin-root PWA paths
