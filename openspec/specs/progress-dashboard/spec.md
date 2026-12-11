# progress-dashboard Specification

## Purpose
Gives each signed-in learner a dashboard of reports about their own progress (how far they are, how consistent they are, where they struggle, and what they have shipped), so they know what to study next.

## Requirements

### Requirement: Overall and per-level completion
The dashboard SHALL show overall course completion for levels 1–6 as a percentage of gradable blocks completed, and each level's completion percentage, with the bonus level shown separately as "Optional".

#### Scenario: Learner partway through the course
- **WHEN** a learner has completed every gradable block of Level 1 and half of Level 2's
- **THEN** Level 1 shows 100%, Level 2 shows 50%, and overall completion reflects the completed share of all level 1–6 gradable blocks

#### Scenario: New learner
- **WHEN** a learner with no progress opens the dashboard
- **THEN** every level shows 0% and a "Start Level 1" link to the first lesson is shown

### Requirement: Continue where you left off
The dashboard SHALL link to the lesson the learner should continue: the most recently active lesson that is in progress, or else the first lesson in curriculum order that is not completed.

#### Scenario: Lesson in progress
- **WHEN** a learner's most recent activity was in "Channels", which is in progress
- **THEN** the dashboard shows "Continue: Channels" linking to that lesson

### Requirement: Daily streak
The dashboard SHALL show the current streak (consecutive days, in the learner's local time zone, with at least one block completion or exercise attempt, ending today or yesterday) and the longest streak.

#### Scenario: Streak continues
- **WHEN** a learner was active on each of the last three days including today
- **THEN** the current streak is 3 days

#### Scenario: Streak broken
- **WHEN** a learner's last activity was three days ago
- **THEN** the current streak is 0 days and the longest streak is unchanged

### Requirement: Activity heatmap
The dashboard SHALL show a calendar heatmap of the last 26 weeks, one cell per day, shaded by the number of block completions and exercise attempts that day, with the exact count available for each day.

#### Scenario: Inspect a day
- **WHEN** a learner focuses or hovers a heatmap cell for a day with 5 activities
- **THEN** the date and "5 activities" are shown

### Requirement: First-try pass rate
The dashboard SHALL show the first-try pass rate: the share of attempted code exercises whose first Check passed.

#### Scenario: Pass rate calculation
- **WHEN** a learner attempted 10 exercises and 7 passed on their first Check
- **THEN** the first-try pass rate shows 70%

#### Scenario: No attempts yet
- **WHEN** a learner has not checked any exercise
- **THEN** the pass rate shows "No attempts yet" instead of a percentage

### Requirement: Weakest topics
The dashboard SHALL list up to three topic tags with the lowest first-try pass rate among topics with at least three attempted exercises, each linking to a lesson tagged with that topic.

#### Scenario: Weak topic identified
- **WHEN** a learner's first-try pass rate is 30% for `concurrency` and above 70% for all other topics with three or more attempted exercises
- **THEN** `concurrency` is listed first among the weakest topics with a link to a concurrency lesson

#### Scenario: Not enough data
- **WHEN** no topic has three or more attempted exercises
- **THEN** the section shows "Keep practicing: we'll show your weakest topics after a few more exercises."

### Requirement: Capstone milestones shipped
The dashboard SHALL show the Pulse capstone milestones in order with their status (not submitted, submitted, verified), and the count of verified milestones.

#### Scenario: Milestones shown
- **WHEN** a learner has verified milestones v0.1 and v0.2
- **THEN** the dashboard shows "2 of 6 milestones shipped" with v0.1 and v0.2 marked verified

### Requirement: Dashboard reports are accessible
Every chart on the dashboard SHALL have a text or table alternative that conveys the same data, and colors SHALL NOT be the only means of conveying a value.

#### Scenario: Screen reader reads the heatmap
- **WHEN** a screen-reader user reaches the activity heatmap
- **THEN** they can access a summary of activity per week as text
