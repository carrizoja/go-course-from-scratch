package main

import "testing"

// hidden:ex-max-generic
func TestMaxGeneric(t *testing.T) {
	if got := Max([]int64{1, 9, 3}); got != 9 { t.Errorf("Max int64 = %v, want 9", got) }
	if got := Max([]float64{0.5, 2.5, 1.0}); got != 2.5 { t.Errorf("Max float64 = %v, want 2.5", got) }
}
