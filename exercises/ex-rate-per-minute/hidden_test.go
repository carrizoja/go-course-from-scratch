package main

import "testing"

// hidden:ex-rate-per-minute
func TestRatePerMinute(t *testing.T) {
	if got := RatePerMinute(120, 2); got != 60 { t.Errorf("got %v want 60", got) }
	if got := RatePerMinute(10, 0); got != 0 { t.Errorf("zero minutes got %v want 0", got) }
	if got := RatePerMinute(0, 5); got != 0 { t.Errorf("zero total got %v want 0", got) }
}
