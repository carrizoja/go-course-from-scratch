package main

import "testing"

// hidden:ex-drain-wait
func TestWaitDrain(t *testing.T) {
	open := make(chan struct{})
	if got := WaitDrain(open); got != "waiting" { t.Errorf("open = %q, want waiting", got) }
	closed := make(chan struct{}); close(closed)
	if got := WaitDrain(closed); got != "drained" { t.Errorf("closed = %q, want drained", got) }
}
