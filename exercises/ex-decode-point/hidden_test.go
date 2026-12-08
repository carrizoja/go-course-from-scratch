package main

import "testing"

// hidden:ex-decode-point
func TestDecodePoint(t *testing.T) {
	p, err := DecodePoint([]byte(`{"x":3,"y":4}`))
	if err != nil || p.X != 3 || p.Y != 4 { t.Errorf("DecodePoint = %v,%v want {3 4},nil", p, err) }
	if _, err := DecodePoint([]byte(`nope`)); err == nil { t.Error("invalid JSON: want error, got nil") }
}
