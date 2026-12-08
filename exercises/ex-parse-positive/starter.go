package main

import (
	"errors"
	"strconv"
)

var ErrNotPositive = errors.New("not positive")

func ParsePositive(s string) (int, error) {
	n, err := strconv.Atoi(s)
	if err != nil { return 0, err }
	// TODO: reject n <= 0 with an error wrapping ErrNotPositive.
	return n, nil
}
