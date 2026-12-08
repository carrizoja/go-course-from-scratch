package main

import "testing"

// hidden:ex-join-path
func TestJoinPath(t *testing.T) {
	if got := JoinPath("/api/", "/v1/", "checks"); got != "api/v1/checks" { t.Errorf("JoinPath = %q", got) }
	if got := JoinPath(); got != "" { t.Errorf("JoinPath() = %q, want empty", got) }
	if got := JoinPath("", "/"); got != "" { t.Errorf("JoinPath empties = %q, want empty", got) }
}
