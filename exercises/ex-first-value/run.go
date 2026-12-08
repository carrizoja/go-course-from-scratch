package main

import "fmt"

func main() { a := make(chan int, 1); b := make(chan int, 1); b <- 3; fmt.Println(FirstValue(a, b)) }
