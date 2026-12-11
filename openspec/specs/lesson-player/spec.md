# lesson-player Specification

## Purpose
Lets learners browse the curriculum and work through a lesson's blocks in the browser, answering questions with immediate feedback and moving between lessons in course order.

## Requirements

### Requirement: Course map lists all levels and lessons
The course map SHALL list every level and its lessons in curriculum order. For a signed-in learner, each lesson SHALL show its status: not started, in progress, or completed.

#### Scenario: Visitor sees the course map
- **WHEN** a visitor who is not signed in opens the course map
- **THEN** all levels and lessons are listed in order without status indicators

#### Scenario: Signed-in learner sees lesson status
- **WHEN** a signed-in learner who completed every block of "Pointers" opens the course map
- **THEN** "Pointers" is marked completed

### Requirement: Lesson page renders all blocks in order
A lesson page SHALL render every block of the lesson in its defined order: text as formatted prose with Go syntax-highlighted code, diagrams as images with a text alternative, and question and exercise blocks as interactive components.

#### Scenario: Lesson renders blocks in order
- **WHEN** a lesson with a text block, a diagram block and a multiple-choice block is opened
- **THEN** the three blocks appear in that order

#### Scenario: Unknown lesson
- **WHEN** a lesson URL with an identifier that does not exist is opened
- **THEN** a "Lesson not found" page with a link back to the course map is shown

### Requirement: Multiple-choice answers get immediate feedback
Selecting an option in a multiple-choice block and submitting SHALL immediately show whether it is correct, along with the block's explanation. A learner MAY retry after a wrong answer.

#### Scenario: Correct answer
- **WHEN** a learner submits the correct option
- **THEN** the block shows "Correct" and the explanation, and the block is recorded as completed for a signed-in learner

#### Scenario: Wrong answer
- **WHEN** a learner submits a wrong option
- **THEN** the block shows "Not quite" and the explanation, and the learner can choose another option

### Requirement: Fill-in-the-blank answers get immediate feedback
Submitting a fill-in-the-blank block SHALL mark each blank correct or incorrect, ignoring leading and trailing whitespace, and show the explanation once all blanks are correct.

#### Scenario: All blanks correct
- **WHEN** a learner fills every blank with an accepted answer and submits
- **THEN** every blank is marked correct, the explanation is shown, and the block is recorded as completed for a signed-in learner

#### Scenario: One blank incorrect
- **WHEN** a learner submits with one blank incorrect
- **THEN** that blank is marked incorrect, the others are marked correct, and the learner can edit and resubmit

### Requirement: Lesson navigation
Each lesson page SHALL offer links to the previous and next lessons in curriculum order, crossing level boundaries, and a link back to the course map.

#### Scenario: Last lesson of a level
- **WHEN** a learner is on the last lesson of Level 1
- **THEN** the "Next" link leads to the first lesson of Level 2

#### Scenario: First lesson of the course
- **WHEN** a learner is on the first lesson of Level 1
- **THEN** no "Previous" link is shown

### Requirement: Keyboard and screen-reader accessibility
All interactive lesson elements SHALL be usable with the keyboard alone, have visible focus indicators and accessible names, and announce answer feedback to assistive technology.

#### Scenario: Answer with keyboard only
- **WHEN** a learner uses only the keyboard to select a multiple-choice option and submit
- **THEN** the answer is submitted and the feedback is announced by a screen reader
