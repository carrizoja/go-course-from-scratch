package main

import "testing"

// hidden:ex-rectangle-area
func TestArea(t *testing.T) {
	if got := (Rectangle{Width:3, Height:4}).Area(); got != 12 { t.Errorf("Area = %d, want 12", got) }
	if got := (Rectangle{}).Area(); got != 0 { t.Errorf("Area(zero) = %d, want 0", got) }
}
