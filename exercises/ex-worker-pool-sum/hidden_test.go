package main

import "testing"

// hidden:ex-worker-pool-sum
func TestPoolSum(t *testing.T) {
	if got := PoolSum([]int{1,2,3,4}, 2); got != 10 { t.Errorf("PoolSum = %d, want 10", got) }
	if got := PoolSum(nil, 4); got != 0 { t.Errorf("PoolSum(nil) = %d, want 0", got) }
	if got := PoolSum([]int{5}, 0); got != 5 { t.Errorf("PoolSum workers=0 = %d, want 5", got) }
}
