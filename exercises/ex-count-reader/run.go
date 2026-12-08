package main

import (
	"fmt"
	"strings"
)

func main() { n, _ := CountBytes(strings.NewReader("abc")); fmt.Println(n) }
