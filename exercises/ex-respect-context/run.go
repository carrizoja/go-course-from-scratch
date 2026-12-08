package main

import (
	"context"
	"fmt"
)

func main() { fmt.Println(Fetch(context.Background(), func() string { return "ok" })) }
