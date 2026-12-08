package main

import "sync"

type Counter struct {
	mu sync.Mutex
	n int
}

func (c *Counter) Add(n int) {
	// TODO: lock, add, unlock.
}

func (c *Counter) Value() int {
	// TODO: lock, read, unlock.
	return 0
}
