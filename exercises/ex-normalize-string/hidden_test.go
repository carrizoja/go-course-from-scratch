package main

import "testing"

// hidden:ex-normalize-string
func TestNormalize(t *testing.T) {
	cases := map[string]string{"  Go  ": "go", "ABC": "abc", "": "", "  ": ""}
	for in, want := range cases {
		if got := Normalize(in); got != want { t.Errorf("Normalize(%q) = %q, want %q", in, got, want) }
	}
}
