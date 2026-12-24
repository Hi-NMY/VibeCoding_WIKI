# demo-preview Specification

## Purpose
让访客在不离开作品集导航的情况下安全操作单个项目的用户端或管理端演示，同时隔离演示的路由、样式、状态和运行资源。

## Requirements

### Requirement: Isolated demo rendering

The system SHALL render a project demonstration inside an isolated browser execution context so that its global styles, routes, timers, storage, and authentication state do not modify the portfolio host or another project.

#### Scenario: Open a project demonstration

- **WHEN** a visitor opens an available user-facing or admin demonstration
- **THEN** the demonstration loads in an isolated execution context
- **AND** the portfolio navigation remains available outside that context

#### Scenario: Leave a project demonstration

- **WHEN** a visitor returns from a demonstration to the project case
- **THEN** the demonstration execution context is removed and its active timers and retained memory can be released

### Requirement: On-demand preview loading

The system MUST load demonstration application resources only after the visitor requests that demonstration. The project catalog and case detail views MUST NOT preload complete demonstration applications.

#### Scenario: Browse without opening a demo

- **WHEN** a visitor browses the catalog or reads a project case without selecting a preview action
- **THEN** no demo application bundle is loaded

#### Scenario: Open one preview

- **WHEN** a visitor requests one project demonstration
- **THEN** the system loads only the requested demonstration application and does not mount any other project demonstration

### Requirement: Preview side selection

The system SHALL let a visitor switch between user-facing and admin demonstrations when both are listed for the current project, and MUST preserve the project context while switching.

#### Scenario: Switch available preview side

- **WHEN** a visitor with a project preview open selects the other available side
- **THEN** the system replaces the current demonstration with the selected side for the same project
- **AND** at most one demonstration remains mounted

#### Scenario: Requested side unavailable

- **WHEN** a visitor requests a preview side that is not declared available
- **THEN** the system displays an unavailable state without starting a broken demonstration request

### Requirement: Preview controls

The preview experience SHALL provide actions to enter full-screen mode, exit full-screen mode, return to the project case, and reset the active demonstration data.

#### Scenario: Enter and exit full-screen

- **WHEN** a visitor enters full-screen preview and later exits it
- **THEN** the system returns to the preview layout without losing the project and preview side context

#### Scenario: Reset demonstration data

- **WHEN** a visitor activates reset for a demonstration that declares reset support
- **THEN** the demonstration returns to its initial seed state

#### Scenario: Reset support unavailable

- **WHEN** a demonstration does not declare reset support
- **THEN** the reset action is disabled or omitted and the reason is exposed to assistive technology

### Requirement: Preview lifecycle states

The preview experience MUST communicate loading, empty, unavailable, and runtime failure states without leaving an indefinite blank frame.

#### Scenario: Demonstration loading

- **WHEN** the requested demonstration is loading
- **THEN** the preview displays a loading state outside the embedded application

#### Scenario: Demonstration runtime failure

- **WHEN** the embedded demonstration reports or encounters a load failure
- **THEN** the preview displays a recoverable failure state with retry and return actions
