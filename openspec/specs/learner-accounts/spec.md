# learner-accounts Specification

## Purpose
Lets learners create an account and sign in so their course progress is saved to that account and follows them across devices, while keeping each learner's data private to them.

## Requirements

### Requirement: Sign in with GitHub
The system SHALL let a visitor sign up or sign in with their GitHub account. The first successful sign-in SHALL create a learner account with the GitHub display name and avatar.

#### Scenario: First sign-in creates an account
- **WHEN** a visitor without an account chooses "Sign in with GitHub" and authorizes the application
- **THEN** a learner account is created and the visitor lands on the dashboard signed in, with their GitHub name and avatar shown in the header

#### Scenario: Returning learner signs in
- **WHEN** a learner with an existing account signs in with GitHub
- **THEN** no new account is created and the learner sees their existing progress

#### Scenario: Authorization is cancelled
- **WHEN** a visitor cancels the GitHub authorization screen
- **THEN** they return to the sign-in page with the message "Sign-in was cancelled. You can try again anytime." and no account is created

### Requirement: Sign out
The system SHALL let a signed-in learner sign out from any page, ending their session on that device.

#### Scenario: Learner signs out
- **WHEN** a signed-in learner chooses "Sign out"
- **THEN** their session ends, they are redirected to the home page, and protected pages are no longer accessible without signing in again

### Requirement: Public and protected pages
The home page, the course map and lesson content SHALL be readable without an account. The dashboard, running or checking code, and saving progress SHALL require a signed-in learner.

#### Scenario: Visitor reads a lesson
- **WHEN** a visitor who is not signed in opens a lesson
- **THEN** the lesson text and questions are shown, and exercise Run/Check buttons are replaced by a "Sign in to run code and save progress" prompt

#### Scenario: Visitor opens the dashboard
- **WHEN** a visitor who is not signed in opens the dashboard URL
- **THEN** they are redirected to the sign-in page and, after signing in, returned to the dashboard

### Requirement: Learner data isolation
A learner SHALL only be able to read and modify their own progress, attempts and submissions. Requests for another learner's data SHALL be refused, even when made directly against the data API.

#### Scenario: Attempt to read another learner's progress
- **WHEN** a signed-in learner requests progress records belonging to a different learner
- **THEN** no records are returned

#### Scenario: Attempt to write another learner's progress
- **WHEN** a signed-in learner tries to create or change a progress record with another learner's identifier
- **THEN** the write is rejected and the other learner's data is unchanged

### Requirement: Account deletion
A signed-in learner SHALL be able to delete their account, which permanently removes their account and all of their progress, attempts and submissions after an explicit confirmation.

#### Scenario: Learner deletes their account
- **WHEN** a learner chooses "Delete account" and confirms by typing `DELETE`
- **THEN** their account and all associated data are removed, they are signed out, and signing in again with GitHub creates a fresh account with no progress

#### Scenario: Deletion is not confirmed
- **WHEN** a learner opens "Delete account" but does not type `DELETE`
- **THEN** the delete action stays disabled and no data is removed
