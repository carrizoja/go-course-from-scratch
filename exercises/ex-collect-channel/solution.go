package main

func Collect(ch <-chan int, n int) []int {
	out := make([]int, 0, n)
	for i := 0; i < n; i++ { out = append(out, <-ch) }
	return out
}
