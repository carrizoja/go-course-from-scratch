# capstone-labs Specification

## Purpose
Guides learners through building "Pulse", a self-hosted uptime monitor, in their own GitHub repository across the course levels, verifies each milestone, and equips them to present the finished project on GitHub, LinkedIn and a professional portfolio.

## Requirements

### Requirement: Pulse milestones follow the levels
The course SHALL define six Pulse milestones, one at the end of each of levels 1–6, each with a brief, acceptance criteria, and a target release tag. Together the milestones build Pulse from a CLI into a production service.

#### Scenario: Milestones and their scope
- **WHEN** the list of Pulse milestones is inspected
- **THEN** it contains, in order: v0.1 CLI that checks one URL (Level 1); v0.2 YAML config and typed errors (Level 2); v0.3 HTTP, TCP and DNS checkers behind a common interface, with table-driven tests (Level 3); v0.4 concurrent checks with a worker pool, timeouts and cancellation, passing the race detector (Level 4); v0.5 REST API with check history stored in Postgres (Level 5); v1.0 Docker image, CI, metrics, alerts and a status page (Level 6)

#### Scenario: Milestone appears after its level
- **WHEN** the course map is shown
- **THEN** each level ends with its Pulse milestone, showing the release tag it targets

#### Scenario: Milestone brief is complete
- **WHEN** any milestone page is opened
- **THEN** it shows the goal, the acceptance criteria as a checklist, the target tag, and links to the lessons it builds on

### Requirement: Optional Raft milestone
The course SHALL define an optional bonus milestone v1.1 "Multi-node Pulse with Raft" after the bonus level. It MUST NOT count toward the six milestones.

#### Scenario: Bonus milestone is optional
- **WHEN** a learner has verified all six milestones but not v1.1
- **THEN** the dashboard shows "6 of 6 milestones shipped" and v1.1 as "Optional"

### Requirement: Milestone submission
A signed-in learner SHALL submit a milestone by entering the URL of a public GitHub repository. The URL MUST be a `https://github.com/<owner>/<repo>` address; the learner's previous submission for the same course SHALL be offered as the default.

#### Scenario: Valid submission
- **WHEN** a learner submits `https://github.com/ana/pulse` for milestone v0.1
- **THEN** the submission is saved with status "submitted" and verification starts

#### Scenario: Invalid URL
- **WHEN** a learner submits `https://gitlab.com/ana/pulse`
- **THEN** the submission is refused with the message "Enter a public GitHub repository URL, like https://github.com/you/pulse."

### Requirement: Automatic milestone verification
Verification SHALL confirm that the repository is public and has a tag matching the milestone (for example `v0.1.0` or `v0.1`). For v1.0 it SHALL also confirm that the repository has a README, a GitHub Actions workflow, and a successful workflow run for the tagged commit. A milestone passing every check SHALL become "verified"; otherwise it SHALL stay "submitted" with each failed check listed.

#### Scenario: Tag present
- **WHEN** a learner's public repository has tag `v0.2.0` and they submit milestone v0.2
- **THEN** the milestone becomes "verified"

#### Scenario: Tag missing
- **WHEN** a learner's repository has no tag matching v0.3
- **THEN** the milestone stays "submitted" and shows "No tag v0.3 or v0.3.x found. Push a tag with `git tag v0.3.0 && git push --tags`." with a "Verify again" action

#### Scenario: Repository is private or missing
- **WHEN** the submitted repository is private or does not exist
- **THEN** the milestone stays "submitted" and shows "We can't see this repository. Make sure it exists and is public."

#### Scenario: GitHub unavailable
- **WHEN** GitHub cannot be reached during verification
- **THEN** the milestone stays "submitted" with "GitHub is unavailable right now. Try verifying again later." and no check is reported as failed

### Requirement: Portfolio kit
After v1.0 is verified, the course SHALL provide a portfolio kit: a README checklist (overview, architecture diagram, how to run, design decisions, benchmarks), a suggested LinkedIn post text that includes the learner's repository URL, and a short project summary for a portfolio or CV.

#### Scenario: Kit unlocked
- **WHEN** a learner's v1.0 milestone becomes verified
- **THEN** the portfolio kit page shows the README checklist and the LinkedIn post and summary texts with their repository URL filled in, each with a "Copy" action

#### Scenario: Kit locked
- **WHEN** a learner without a verified v1.0 opens the portfolio kit page
- **THEN** the page explains that the kit unlocks after v1.0 is verified and links to the v1.0 milestone
