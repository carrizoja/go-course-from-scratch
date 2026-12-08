package main

import "testing"

// hidden:ex-parallel-sum
func TestParallelSum(t *testing.T) {
	if got := ParallelSum([]int{1,2,3,4,5}); got != 15 { t.Errorf("ParallelSum = %d, want 15", got) }
	if got := ParallelSum(nil); got != 0 { t.Errorf("ParallelSum(nil) = %d, want 0", got) }
}
