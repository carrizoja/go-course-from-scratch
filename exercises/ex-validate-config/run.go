package main

import "fmt"

func main() { fmt.Println(Config{Addr: ":8080", Port: 8080}.Validate()) }
