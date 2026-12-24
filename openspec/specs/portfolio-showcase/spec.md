# portfolio-showcase Specification

## Purpose
让访客能够浏览和筛选已确认的开发项目，并通过项目详情判断业务范围、技术框架、更新时间和可预览端是否符合需要。

## Requirements

### Requirement: Public project catalog

The system SHALL present only projects included in the maintained project manifest. Each catalog entry MUST expose the project title, concise introduction, technology frameworks, user-facing demo availability, admin demo availability, and last updated date.

#### Scenario: Load confirmed projects

- **WHEN** a visitor opens the portfolio project catalog
- **THEN** the system displays only the confirmed portfolio projects from the project manifest
- **AND** each entry shows its title, introduction, technologies, preview availability, and last updated date

#### Scenario: Omit unconfirmed projects

- **WHEN** a source project is not included in the maintained project manifest
- **THEN** the project does not appear in the public catalog or search results

### Requirement: Project discovery

The system SHALL allow visitors to search projects by title and filter them by business type, technology framework, and available demo side.

#### Scenario: Search by title

- **WHEN** a visitor enters text matching a project title
- **THEN** the catalog displays that project and hides projects whose searchable metadata does not match

#### Scenario: Filter available demo sides

- **WHEN** a visitor filters for projects with a user-facing demo, admin demo, or both
- **THEN** the catalog displays only projects whose manifest declares the requested preview availability

#### Scenario: Clear filters

- **WHEN** a visitor clears the active search and filters
- **THEN** the catalog returns to the complete confirmed project set

### Requirement: Project case details

The system SHALL provide a case detail view for every catalog project. The detail view MUST show the business introduction, technology frameworks, last updated date, available preview sides, and the project-specific user-facing and admin entry points.

#### Scenario: Open project case

- **WHEN** a visitor selects a project from the catalog
- **THEN** the system displays that project's case details
- **AND** the available user-facing and admin preview actions point to the same project

#### Scenario: Preview side unavailable

- **WHEN** a project declares that one preview side is unavailable
- **THEN** the detail view identifies that side as unavailable and does not present an active entry for it

### Requirement: Author profile access

The system SHALL provide a discoverable author profile containing a configured display name or public account, role, skills or focus areas, optional introduction, avatar, and GitHub link. Missing optional information MAY use an explicit placeholder, but the system MUST NOT present placeholder text as a verified personal fact.

#### Scenario: Open the author profile

- **WHEN** a visitor activates the author profile entry
- **THEN** the system exposes the configured author identity, role, skills or focus areas, avatar, and GitHub link

#### Scenario: Optional author information is missing

- **WHEN** the author profile has no configured introduction or contact detail
- **THEN** the system omits the field or labels it as a placeholder without inventing personal information

### Requirement: Mock demonstration disclosure

The system MUST distinguish online front-end mock demonstrations from the source project's backend and database capabilities. A case MUST NOT claim that its online demonstration is backed by a live backend, database, payment, logistics, or storage service.

#### Scenario: View online demonstration notice

- **WHEN** a visitor views a project case or preview entry
- **THEN** the system states that the online demonstration uses front-end mock data
- **AND** it may describe the original project's backend and database support without presenting those services as active in the online demonstration
