package main

import (
	"fmt"
	"strconv"
)

func ParsePort(s string) (int, error) {
	if s == "" { return 8080, nil }
	port, err := strconv.Atoi(s)
	if err != nil { return 0, fmt.Errorf("invalid PORT %q: %w", s, err) }
	if port < 1 || port > 65535 { return 0, fmt.Errorf("PORT %d out of range 1-65535", port) }
	return port, nil
}
