# code-runner Specification

## Purpose
Lets signed-in learners edit, run and check Go code from inside a lesson, executing it through the official Go Playground via the platform's server and grading it against hidden tests that never reach the browser.

## Requirements

### Requirement: Code editor with Go highlighting
Each code exercise SHALL show an editor preloaded with the exercise's starter code, with Go syntax highlighting, line numbers, tab indentation, and a "Reset" action that restores the starter code after confirmation.

#### Scenario: Editor loads starter code
- **WHEN** a learner opens a lesson with a code exercise for the first time
- **THEN** the editor shows the exercise's starter code with Go highlighting

#### Scenario: Reset restores starter code
- **WHEN** a learner edits the code, chooses "Reset" and confirms
- **THEN** the editor shows the original starter code

### Requirement: Draft code is kept on the learner's device
The editor SHALL keep the learner's latest unsaved code for each exercise on the current device so it survives a page reload. Draft code MUST NOT be stored on the server.

#### Scenario: Draft survives reload
- **WHEN** a learner edits an exercise and reloads the page on the same device
- **THEN** the editor shows their edited code

### Requirement: Run compiles and executes the learner's code
Choosing "Run" SHALL send the learner's code to the platform server, which compiles and runs it through the Go Playground and returns the program output, compiler errors, and `go vet` findings. Output SHALL be shown in an output panel, with standard output and errors distinguishable.

#### Scenario: Program prints output
- **WHEN** a signed-in learner runs code that prints `hello, gopher`
- **THEN** the output panel shows `hello, gopher`

#### Scenario: Compiler error
- **WHEN** a signed-in learner runs code with an unused variable `x`
- **THEN** the output panel shows the compiler error including `declared and not used: x` and the line number

### Requirement: Check grades the learner's code with hidden tests
Choosing "Check" SHALL grade the learner's code on the server against the exercise's hidden tests and return, per test, its name and pass/fail result with the failure message. When all tests pass, the exercise SHALL be recorded as passed.

#### Scenario: All hidden tests pass
- **WHEN** a signed-in learner checks code that satisfies every hidden test
- **THEN** the panel shows "All tests passed" with each test name marked passed, and the exercise is recorded as passed

#### Scenario: Some hidden tests fail
- **WHEN** a signed-in learner checks code that fails one hidden test
- **THEN** the panel shows that test's name and failure message, and the exercise is recorded as a failed attempt

#### Scenario: Hidden tests stay on the server
- **WHEN** a learner checks code
- **THEN** the response contains test names and results but not the hidden test source

### Requirement: Running code requires a signed-in learner
Run and Check requests SHALL be accepted only from a signed-in learner. Requests without a valid session SHALL be refused without contacting the Go Playground.

#### Scenario: Request without a session
- **WHEN** a request to run code arrives without a valid session
- **THEN** it is refused with an "unauthorized" response and nothing is sent to the Go Playground

### Requirement: Per-learner rate limit
The server SHALL accept at most 20 Run or Check requests per learner per minute, and SHALL reject code larger than 64 KB. Rejected requests MUST NOT be forwarded to the Go Playground.

#### Scenario: Rate limit exceeded
- **WHEN** a learner sends a 21st Run request within one minute
- **THEN** the request is refused, the panel shows "You're running code too fast. Try again in a few seconds.", and Run is accepted again once the minute has passed

#### Scenario: Code too large
- **WHEN** a learner runs code larger than 64 KB
- **THEN** the request is refused with the message "Code is too large to run (limit 64 KB)."

### Requirement: Loading state during execution
While a Run or Check request is in progress, the Run and Check buttons SHALL be disabled and the output panel SHALL show a running indicator.

#### Scenario: Double submission is prevented
- **WHEN** a learner clicks "Run" and the request has not finished
- **THEN** both buttons are disabled until the result arrives

### Requirement: Friendly handling of Go Playground unavailability
If the Go Playground is unreachable, times out after 15 seconds, or returns an unexpected response, the output panel SHALL show "The Go Playground is unavailable right now. Your code is safe; try again in a moment." The rest of the lesson MUST remain usable, and no attempt SHALL be recorded.

#### Scenario: Playground times out
- **WHEN** the Go Playground does not answer within 15 seconds
- **THEN** the panel shows the unavailability message, the buttons are enabled again, and no exercise attempt is recorded

### Requirement: Learner code is not stored or shared
Learner code SHALL be sent only to the Go Playground and MUST NOT be stored on the platform server or in its database, or written to server logs. Only a hash of the checked code MAY be stored with an attempt.

#### Scenario: Attempt is recorded without code
- **WHEN** a learner checks code
- **THEN** the stored attempt contains the result and a hash of the code, but not the code itself
