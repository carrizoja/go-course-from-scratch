package main

func Max[T int64 | float64](xs []T) T {
	var m T
	for i, x := range xs {
		if i == 0 || x > m { m = x }
	}
	return m
}
