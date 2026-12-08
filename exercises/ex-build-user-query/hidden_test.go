package main

import (
	"strings"
	"testing"
)

// hidden:ex-build-user-query
func TestBuildUserQuery(t *testing.T) {
	q, args := BuildUserQuery(42)
	if q != "SELECT id, name FROM users WHERE id = $1" { t.Errorf("query = %q", q) }
	if len(args) != 1 || args[0] != 42 { t.Errorf("args = %v, want [42]", args) }
	if strings.Contains(q, "42") { t.Error("query string must not contain the id value") }
}
