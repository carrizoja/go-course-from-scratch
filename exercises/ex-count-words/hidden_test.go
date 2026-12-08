package main

import "testing"

// hidden:ex-count-words
func TestCountWords(t *testing.T) {
	cases := map[string]int{"": 0, "one": 1, " a  b c ": 3, "go is fun": 3}
	for in, want := range cases {
		if got := CountWords(in); got != want { t.Errorf("CountWords(%q) = %d, want %d", in, got, want) }
	}
}
