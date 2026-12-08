package main

import "testing"

// hidden:ex-grade-letter
func TestGrade(t *testing.T) {
	cases := []struct{ score int; want string }{ {95,"A"},{90,"A"},{85,"B"},{71,"C"},{60,"D"},{59,"F"},{0,"F"} }
	for _, c := range cases {
		if got := Grade(c.score); got != c.want { t.Errorf("Grade(%d) = %q, want %q", c.score, got, c.want) }
	}
}
