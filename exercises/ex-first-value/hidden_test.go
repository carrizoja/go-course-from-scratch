package main

import "testing"

// hidden:ex-first-value
func TestFirstValue(t *testing.T) {
	a := make(chan int, 1); b := make(chan int, 1)
	b <- 42
	if got := FirstValue(a, b); got != 42 { t.Errorf("FirstValue = %d, want 42", got) }
	c := make(chan int, 1); d := make(chan int, 1)
	c <- 7
	if got := FirstValue(c, d); got != 7 { t.Errorf("FirstValue = %d, want 7", got) }
}
