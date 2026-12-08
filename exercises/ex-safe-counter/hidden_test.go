package main

import (
	"sync"
	"testing"
)

// hidden:ex-safe-counter
func TestCounter(t *testing.T) {
	c := &Counter{}
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); c.Add(1) }()
	}
	wg.Wait()
	if got := c.Value(); got != 50 { t.Errorf("Value = %d, want 50", got) }
}
