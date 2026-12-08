package main

func CommonPrefix(a, b []string) int {
	n := len(a)
	if len(b) < n { n = len(b) }
	i := 0
	for i < n && a[i] == b[i] { i++ }
	return i
}
