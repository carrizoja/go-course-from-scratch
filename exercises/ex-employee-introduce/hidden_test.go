package main

import "testing"

// hidden:ex-employee-introduce
func TestIntroduce(t *testing.T) {
	e := Employee{Person: Person{Name: "Ana"}, ID: 7}
	if got := e.Introduce(); got != "Ana (#7)" { t.Errorf("Introduce = %q, want Ana (#7)", got) }
}
