package main

import "testing"

// hidden:ex-sum-valuers
type fixed struct{ v int }
func (f fixed) Value() int { return f.v }
func TestSumValues(t *testing.T) {
	got := SumValues([]Valuer{fixed{1}, nil, fixed{2}, fixed{3}})
	if got != 6 { t.Errorf("SumValues = %d, want 6", got) }
	if got := SumValues(nil); got != 0 { t.Errorf("SumValues(nil) = %d, want 0", got) }
}
