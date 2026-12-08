package main

import "fmt"

func main() { c := &Counter{}; c.Add(3); fmt.Println(c.Value()) }
