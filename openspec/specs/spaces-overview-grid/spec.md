# spaces-overview-grid Specification

## Purpose
Lay out space cards in the spaces overview across screen sizes.

## Requirements

### Requirement: Space cards use responsive grid sizing
Space cards in the SpacesOverview SHALL span the full row on extra-small screens. On medium and larger screens, two or more spaces SHALL be laid out in two columns (`md: 6, lg: 6`), and a single space SHALL span the full row (`md: 12, lg: 12`).

#### Scenario: Single space fills the row
- **WHEN** the user belongs to exactly one space and views the Spaces tab on a medium or larger screen
- **THEN** the space card SHALL occupy all 12 grid columns

#### Scenario: Multiple spaces render in two columns
- **WHEN** the user belongs to two or more spaces
- **THEN** each space card SHALL occupy 6 of 12 grid columns on medium+ screens

#### Scenario: Mobile layout
- **WHEN** the user views the Spaces tab on an extra-small screen (xs)
- **THEN** all space cards SHALL occupy the full row width (12 columns), regardless of count
