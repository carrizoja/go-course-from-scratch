package main

import "sync"

func PoolSum(tasks []int, workers int) int {
	if workers < 1 { workers = 1 }
	jobs := make(chan int)
	results := make(chan int)
	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := range jobs { results <- j }
		}()
	}
	go func() {
		for _, t := range tasks { jobs <- t }
		close(jobs)
		wg.Wait()
		close(results)
	}()
	total := 0
	for r := range results { total += r }
	return total
}
