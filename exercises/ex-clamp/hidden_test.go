package main

import "testing"

// hidden:ex-clamp
func TestClamp(t *testing.T) {
	cases := []struct{ v, min, max, want int }{ {-5,0,10,0}, {5,0,10,5}, {99,0,10,10}, {0,0,10,0}, {10,0,10,10} }
	for _, c := range cases {
		if got := Clamp(c.v, c.min, c.max); got != c.want { t.Errorf("Clamp(%d,%d,%d) = %d, want %d", c.v,c.min,c.max,got,c.want) }
	}
}
