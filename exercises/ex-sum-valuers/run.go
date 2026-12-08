package main

import "fmt"

type fixed struct{ v int }
func (f fixed) Value() int { return f.v }
func main() { fmt.Println(SumValues([]Valuer{fixed{2}, fixed{3}})) }
