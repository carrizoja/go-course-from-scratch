package main

type Valuer interface { Value() int }

func SumValues(items []Valuer) int {
	// TODO: sum Value() of non-nil items.
	return 0
}
