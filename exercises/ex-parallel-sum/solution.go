package main

func ParallelSum(xs []int) int {
	ch := make(chan int, len(xs))
	for _, x := range xs {
		go func(v int) { ch <- v }(x)
	}
	total := 0
	for range xs { total += <-ch }
	return total
}
