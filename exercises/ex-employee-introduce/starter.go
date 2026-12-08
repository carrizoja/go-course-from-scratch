package main

import "fmt"

type Person struct { Name string }

type Employee struct { Person; ID int }

func (e Employee) Introduce() string {
	// TODO: return fmt.Sprintf("%s (#%d)", e.Name, e.ID) style output.
	_ = fmt.Sprint
	return ""
}
