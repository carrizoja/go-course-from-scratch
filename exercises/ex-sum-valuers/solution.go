package main

type Valuer interface { Value() int }

func SumValues(items []Valuer) int {
	total := 0
	for _, it := range items {
		if it != nil { total += it.Value() }
	}
	return total
}
