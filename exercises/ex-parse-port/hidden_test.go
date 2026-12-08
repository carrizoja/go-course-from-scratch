package main

import "testing"

// hidden:ex-parse-port
func TestParsePort(t *testing.T) {
	if p, err := ParsePort(""); err != nil || p != 8080 { t.Errorf("empty = %d,%v want 8080,nil", p, err) }
	if p, err := ParsePort("9000"); err != nil || p != 9000 { t.Errorf("9000 = %d,%v want 9000,nil", p, err) }
	if _, err := ParsePort("abc"); err == nil { t.Error("abc: want error") }
	if _, err := ParsePort("70000"); err == nil { t.Error("70000: want error") }
}
