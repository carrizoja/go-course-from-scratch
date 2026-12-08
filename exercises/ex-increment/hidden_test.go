package main

import "testing"

// hidden:ex-increment
func TestIncrement(t *testing.T) {
	n := 41
	Increment(&n, 1)
	if n != 42 { t.Errorf("n = %d, want 42", n) }
	Increment(&n, 8)
	if n != 50 { t.Errorf("n = %d, want 50", n) }
}
