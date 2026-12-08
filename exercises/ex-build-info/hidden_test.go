package main

import (
	"strings"
	"testing"
)

// hidden:ex-build-info
func TestBuildInfo(t *testing.T) {
	Version, Commit = "v1.2.3", "abc123"
	got := BuildInfo()
	if !strings.Contains(got, "v1.2.3") || !strings.Contains(got, "abc123") { t.Errorf("BuildInfo = %q", got) }
	if got != "version=v1.2.3 commit=abc123" { t.Errorf("BuildInfo exact = %q", got) }
}
