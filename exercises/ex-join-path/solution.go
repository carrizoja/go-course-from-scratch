package main

import "strings"

func JoinPath(parts ...string) string {
	clean := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.Trim(p, "/")
		if p != "" { clean = append(clean, p) }
	}
	return strings.Join(clean, "/")
}
