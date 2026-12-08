package main

import "testing"

// hidden:ex-collect-channel
func TestCollect(t *testing.T) {
	ch := make(chan int, 3)
	ch <- 1; ch <- 2; ch <- 3
	got := Collect(ch, 3)
	if len(got) != 3 || got[0] != 1 || got[1] != 2 || got[2] != 3 { t.Errorf("Collect = %v, want [1 2 3]", got) }
	if got := Collect(ch, 0); len(got) != 0 { t.Errorf("Collect 0 = %v, want empty", got) }
}
