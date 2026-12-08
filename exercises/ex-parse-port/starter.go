package main

import (
	"errors"
	"strconv"
)

func ParsePort(s string) (int, error) {
	// TODO: default 8080, parse and range-check.
	_ = strconv.Atoi
	_ = errors.New
	return 8080, nil
}
