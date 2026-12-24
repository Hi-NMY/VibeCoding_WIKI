# static-delivery Specification

## Purpose
让作品集主站和后续独立演示能够从同一仓库确定性构建为一个静态站点，并通过测试分支预览和发布分支上线。

## Requirements

### Requirement: Single static deployment artifact

The workspace build MUST produce one deployable static artifact containing the portfolio host and every included demonstration under non-conflicting paths.

#### Scenario: Build all workspace applications

- **WHEN** the maintainer runs the root production build command
- **THEN** the workspace builds the portfolio host and included demonstrations
- **AND** the resulting deployment artifact exposes all outputs from one root directory

#### Scenario: Demonstration path isolation

- **WHEN** multiple demonstrations are included in the deployment artifact
- **THEN** each project's user-facing and admin outputs resolve from distinct paths
- **AND** no demonstration writes into another demonstration's asset namespace

### Requirement: SPA navigation fallback

The deployment SHALL return the portfolio host entry document for client-side navigation requests that do not match a static asset, allowing direct navigation and refresh on portfolio routes.

#### Scenario: Refresh a portfolio route

- **WHEN** a visitor directly requests or refreshes a valid portfolio client-side route
- **THEN** the deployment returns the host entry document with a successful navigation response

#### Scenario: Unknown static asset

- **WHEN** a request for a missing non-navigation static asset reaches the deployment
- **THEN** the response does not masquerade as the portfolio host entry document

### Requirement: Deterministic deployment build

The deployment pipeline MUST use a committed dependency lockfile and a declared Node.js major version suitable for the workspace.

#### Scenario: Reproduce dependency installation

- **WHEN** the deployment provider installs dependencies for a commit
- **THEN** it installs from the committed lockfile without rewriting dependency versions
- **AND** it uses the declared Node.js major version

### Requirement: Environment promotion workflow

The project SHALL reserve `main` as the initial baseline branch without ongoing delivery merges, create every change branch from `prd`, validate the change through `test`, and promote the validated change to `prd` for release.

#### Scenario: Start a new change

- **WHEN** the maintainer starts a new OpenSpec change
- **THEN** the change branch is created from the current `prd` branch

#### Scenario: Preview a completed change

- **WHEN** a change is ready for local preview
- **THEN** the change is merged into `test` and the preview environment uses that branch

#### Scenario: Promote a validated change

- **WHEN** the change has been validated on `test`
- **THEN** the same change is promoted from `prd` to the production deployment

#### Scenario: Preserve the initial baseline

- **WHEN** normal feature, preview, or release promotion occurs
- **THEN** no automatic or delivery merge is made into `main`
