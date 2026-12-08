package main

import "testing"

// hidden:ex-majority-vote
func TestMajority(t *testing.T) {
	if got := Majority([]string{"a","a","b"}); got != "a" { t.Errorf("got %q want a", got) }
	if got := Majority([]string{"a","b"}); got != "" { t.Errorf("tie got %q want empty", got) }
	if got := Majority(nil); got != "" { t.Errorf("empty got %q want empty", got) }
}
