package main

import "fmt"

func main() { p, _ := DecodePoint([]byte(`{"x":1,"y":2}`)); fmt.Println(p.X, p.Y) }
