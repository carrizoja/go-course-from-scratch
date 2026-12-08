package main

import (
	"errors"
	"fmt"
	"strconv"
)

var ErrNotPositive = errors.New("not positive")

func ParsePositive(s string) (int, error) {
	n, err := strconv.Atoi(s)
	if err != nil { return 0, fmt.Errorf("parse %q: %w", s, err) }
	if n <= 0 { return 0, fmt.Errorf("%d: %w", n, ErrNotPositive) }
	return n, nil
}
