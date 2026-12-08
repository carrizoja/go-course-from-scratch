package main

import "testing"

// hidden:ex-election-quorum
func TestElectionWinner(t *testing.T) {
	if got := ElectionWinner([]string{"a","b","a"}, 2); got != "a" { t.Errorf("got %q want a", got) }
	if got := ElectionWinner([]string{"a","b"}, 2); got != "" { t.Errorf("no quorum got %q want empty", got) }
	if got := ElectionWinner([]string{"b","a","b"}, 2); got != "b" { t.Errorf("got %q want b", got) }
}
