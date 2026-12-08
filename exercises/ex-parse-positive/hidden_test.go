package main

import (
	"errors"
	"testing"
)

// hidden:ex-parse-positive
func TestParsePositive(t *testing.T) {
	n, err := ParsePositive("12")
	if err != nil || n != 12 { t.Errorf("ParsePositive(12) = %d,%v want 12,nil", n, err) }
	_, err = ParsePositive("0")
	if !errors.Is(err, ErrNotPositive) { t.Errorf("ParsePositive(0) err = %v, want wrapping ErrNotPositive", err) }
	_, err = ParsePositive("-3")
	if !errors.Is(err, ErrNotPositive) { t.Errorf("ParsePositive(-3) err = %v, want wrapping ErrNotPositive", err) }
}
