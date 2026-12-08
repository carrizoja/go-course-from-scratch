package main

import "testing"

// hidden:ex-reverse-runes
func TestReverse(t *testing.T) {
	if got := Reverse("abc"); got != "cba" { t.Errorf("Reverse(abc) = %q, want cba", got) }
	if got := Reverse("héllo"); got != "olléh" { t.Errorf("Reverse(héllo) = %q, want olléh", got) }
	if got := Reverse(""); got != "" { t.Errorf("Reverse(empty) = %q, want empty", got) }
}
