# learner-progress Specification

## Purpose
Records what a signed-in learner has completed and attempted in their account, so progress follows them across devices and feeds the course map and the dashboard.

## Requirements

### Requirement: Block completion is recorded to the account
When a signed-in learner answers a question block correctly or passes a code exercise, the system SHALL record that block as completed in the learner's account with the completion time. Recording a block that is already completed SHALL keep the original completion time.

#### Scenario: Completion follows the learner across devices
- **WHEN** a learner completes a block on one device and later signs in on another device
- **THEN** the block shows as completed on the second device

#### Scenario: Re-answering a completed block
- **WHEN** a learner answers an already completed question again
- **THEN** the block stays completed with its original completion time

### Requirement: Exercise attempts are recorded
Every Check of a code exercise by a signed-in learner SHALL be recorded as an attempt with the exercise identifier, whether it passed, the time, and a hash of the code. Run requests SHALL NOT be recorded as attempts.

#### Scenario: Failed then passed
- **WHEN** a learner checks an exercise and fails, then checks again and passes
- **THEN** two attempts are recorded, the first failed and the second passed, and the exercise block is completed

#### Scenario: Identical resubmission
- **WHEN** a learner checks the exact same code twice
- **THEN** both attempts are recorded with the same code hash

### Requirement: Lesson and level completion are derived
A lesson SHALL be completed when all of its question and exercise blocks are completed, and in progress when at least one but not all are. A level SHALL be completed when all of its lessons are completed. Text and diagram blocks SHALL NOT count toward completion.

#### Scenario: Partially completed lesson
- **WHEN** a learner has completed two of a lesson's three gradable blocks
- **THEN** the lesson is reported as in progress at 67%

#### Scenario: Completed level
- **WHEN** a learner completes the last remaining lesson of Level 2
- **THEN** Level 2 is reported as completed

### Requirement: Progress saving failures are visible
If saving a completion or attempt fails, the system SHALL show the learner "Couldn't save your progress. We'll retry automatically." and retry until it succeeds or the page is closed. The learner's answer feedback MUST still be shown.

#### Scenario: Database temporarily unavailable
- **WHEN** a learner answers a question correctly while the progress store is unreachable
- **THEN** the feedback "Correct" is shown together with the save warning, and the completion is saved once the store becomes reachable again while the page is open

### Requirement: Progress reset
A signed-in learner SHALL be able to reset all course progress after an explicit confirmation. Reset SHALL remove completions, attempts and lab submissions but keep the account.

#### Scenario: Learner resets progress
- **WHEN** a learner chooses "Reset progress" and confirms
- **THEN** every lesson shows as not started, the dashboard shows 0% with no activity, and the learner remains signed in

#### Scenario: Reset is cancelled
- **WHEN** a learner chooses "Reset progress" and then cancels
- **THEN** no progress is removed
