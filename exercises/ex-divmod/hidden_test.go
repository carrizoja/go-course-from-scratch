package main

import "testing"

// hidden:ex-divmod
func TestDivmod(t *testing.T) {
	q, r := Divmod(10, 3)
	if q != 3 || r != 1 { t.Errorf("Divmod(10,3) = %d,%d, want 3,1", q, r) }
	q, r = Divmod(-7, 2)
	if q != -3 || r != -1 { t.Errorf("Divmod(-7,2) = %d,%d, want -3,-1", q, r) }
}
