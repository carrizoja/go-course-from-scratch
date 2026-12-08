package main

import "testing"

// hidden:ex-safe-divide
func TestSafeDivide(t *testing.T) {
	v, ok := SafeDivide(10, 2)
	if v != 5 || !ok { t.Errorf("SafeDivide(10,2) = %d,%v want 5,true", v, ok) }
	v, ok = SafeDivide(1, 0)
	if v != 0 || ok { t.Errorf("SafeDivide(1,0) = %d,%v want 0,false", v, ok) }
}
