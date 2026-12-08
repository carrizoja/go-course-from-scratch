package main

import "time"

func FirstValue(a, b <-chan int) int {
	// TODO: select on a and b.
	_ = time.Now
	return 0
}
