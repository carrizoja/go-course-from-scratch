# course-content Specification

## Purpose
Defines how the Go course curriculum is organized into levels, lessons and typed content blocks, how that content is validated, and which topics each level from fundamentals to production Go must cover.

## Requirements

### Requirement: Curriculum is organized into ordered levels and lessons
The course SHALL organize content into ordered levels, each containing ordered lessons. Every level and lesson MUST have a unique, stable identifier, a title, a short description, and a list of topic tags used for reporting.

#### Scenario: Levels and lessons appear in defined order
- **WHEN** the curriculum is loaded
- **THEN** levels are listed in their defined order and each level's lessons are listed in their defined order

#### Scenario: Identifiers are unique
- **WHEN** two lessons are defined with the same identifier
- **THEN** content validation fails and reports the duplicated identifier

#### Scenario: Lesson without topic tags
- **WHEN** a lesson defines no topic tags
- **THEN** content validation fails and reports the lesson identifier

### Requirement: Lessons are composed of typed content blocks
Each lesson SHALL consist of an ordered list of content blocks, each with an identifier unique within the lesson. Supported block types MUST be: text, diagram, multiple-choice, fill-in-the-blank, and code exercise.

#### Scenario: Unsupported block type
- **WHEN** a lesson contains a block with an unknown type
- **THEN** content validation fails and reports the lesson identifier and the block position

#### Scenario: Duplicate block identifier
- **WHEN** two blocks in the same lesson share an identifier
- **THEN** content validation fails and reports the lesson and block identifiers

### Requirement: Question blocks carry answers and explanations
Multiple-choice blocks SHALL define a prompt, two or more options, exactly one correct option, and an explanation. Fill-in-the-blank blocks SHALL define a prompt containing one or more blanks, the accepted answers per blank, and an explanation.

#### Scenario: Multiple-choice without a single correct option
- **WHEN** a multiple-choice block defines no correct option or more than one
- **THEN** content validation fails for that block

#### Scenario: Blank without accepted answers
- **WHEN** a fill-in-the-blank block has a blank with no accepted answers
- **THEN** content validation fails for that block

### Requirement: Code exercise blocks define starter code, solution and hidden tests
Code exercise blocks SHALL define instructions, starter code, a reference solution, and hidden Go tests. An exercise MAY be marked "fix the compiler error", in which case its starter code MUST fail to compile. Hidden tests and the reference solution MUST NOT be sent to the browser.

#### Scenario: Reference solution passes the hidden tests
- **WHEN** content verification grades an exercise's reference solution against its hidden tests
- **THEN** all hidden tests pass

#### Scenario: Starter code does not pass the hidden tests
- **WHEN** content verification grades an exercise's unmodified starter code
- **THEN** at least one hidden test fails or the code fails to compile

#### Scenario: Fix-the-error starter fails to compile
- **WHEN** the starter code of a "fix the compiler error" exercise is compiled
- **THEN** compilation fails with at least one compiler error

#### Scenario: Hidden material is not exposed
- **WHEN** a lesson page with a code exercise is loaded in the browser
- **THEN** the page and its network responses contain the starter code and instructions but not the hidden tests or the reference solution

### Requirement: Lesson completeness
Every lesson in levels 1–6 SHALL contain at least one text block, at least one multiple-choice or fill-in-the-blank block, and at least one code exercise block. All course content MUST be in English.

#### Scenario: Incomplete lesson
- **WHEN** a lesson in levels 1–6 has no code exercise block
- **THEN** content validation fails and reports the lesson identifier

### Requirement: Level 1 "Foundations" content
The course SHALL ship Level 1 "Foundations" with lessons, in order: Hello Go and the toolchain; Variables, constants and basic types; Control flow; Functions and multiple return values; Arrays, slices and maps; Strings, bytes and runes.

#### Scenario: Level 1 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 1 "Foundations" is first and lists its six lessons in the order above

#### Scenario: Slices lesson includes a diagram
- **WHEN** the "Arrays, slices and maps" lesson is inspected
- **THEN** it contains at least one diagram block showing a slice header (pointer, length, capacity) over its backing array

### Requirement: Level 2 "Types and Errors" content
The course SHALL ship Level 2 "Types and Errors", after Level 1, with lessons, in order: Structs and methods; Pointers; Errors as values; defer, panic and recover; Packages and modules.

#### Scenario: Level 2 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 2 "Types and Errors" follows Level 1 and lists its lessons in the order above

#### Scenario: Errors lesson covers wrapping
- **WHEN** the "Errors as values" lesson is inspected
- **THEN** it contains a code exercise whose hidden tests check error wrapping with `errors.Is` or `errors.As`

### Requirement: Level 3 "Interfaces and Testing" content
The course SHALL ship Level 3 "Interfaces and Testing", after Level 2, with lessons, in order: Interfaces; Embedding and composition; io.Reader and io.Writer; Generics; Table-driven tests.

#### Scenario: Level 3 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 3 "Interfaces and Testing" follows Level 2 and lists its lessons in the order above

### Requirement: Level 4 "Concurrency" content
The course SHALL ship Level 4 "Concurrency", after Level 3, with lessons, in order: Goroutines; Channels; select and timeouts; context; sync primitives and errgroup; Concurrency patterns (worker pools, pipelines, fan-out/fan-in).

#### Scenario: Level 4 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 4 "Concurrency" follows Level 3 and lists its lessons in the order above

#### Scenario: Concurrency lessons include diagrams
- **WHEN** the "Channels" or "Concurrency patterns" lesson is inspected
- **THEN** it contains at least one diagram block showing goroutines communicating through channels

### Requirement: Level 5 "Web and Data" content
The course SHALL ship Level 5 "Web and Data", after Level 4, with lessons, in order: HTTP servers and routing; JSON encoding and decoding; HTTP clients and middleware; Testing HTTP handlers; database/sql and SQL; Configuration and structured logging.

#### Scenario: Level 5 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 5 "Web and Data" follows Level 4 and lists its lessons in the order above

### Requirement: Level 6 "Production Go" content
The course SHALL ship Level 6 "Production Go", after Level 5, with lessons, in order: Project layout and architecture; Graceful shutdown; Docker and multi-stage builds; CI with GitHub Actions and linting; Observability with metrics and traces; Profiling and benchmarks.

#### Scenario: Level 6 lessons are listed in order
- **WHEN** the course map is shown
- **THEN** Level 6 "Production Go" follows Level 5 and lists its lessons in the order above

### Requirement: Bonus level "Distributed Go"
The course SHALL ship an optional bonus level "Distributed Go", after Level 6, introducing consensus and the Raft algorithm. The bonus level MUST be marked optional and MUST NOT count toward overall course completion.

#### Scenario: Bonus level is optional
- **WHEN** a learner completes every lesson of levels 1–6 but none of the bonus level
- **THEN** the course is reported as 100% complete and the bonus level is shown as "Optional"
