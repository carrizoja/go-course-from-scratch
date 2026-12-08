package main

import (
	"strings"
	"testing"
)

// hidden:ex-count-reader
func TestCountBytes(t *testing.T) {
	n, err := CountBytes(strings.NewReader("hello"))
	if err != nil || n != 5 { t.Errorf("CountBytes(hello) = %d,%v want 5,nil", n, err) }
	n, _ = CountBytes(strings.NewReader(""))
	if n != 0 { t.Errorf("CountBytes(empty) = %d, want 0", n) }
}
