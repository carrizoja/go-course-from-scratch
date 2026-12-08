package main

import "fmt"

type Person struct { Name string }

type Employee struct { Person; ID int }

func (e Employee) Introduce() string { return fmt.Sprintf("%s (#%d)", e.Name, e.ID) }
