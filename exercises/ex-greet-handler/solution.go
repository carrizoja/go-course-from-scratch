package main

import (
	"fmt"
	"net/http"
)

func GreetHandler(w http.ResponseWriter, r *http.Request) {
	name := r.URL.Query().Get("name")
	if name == "" { name = "world" }
	_, _ = fmt.Fprintf(w, "hello, %s", name)
}
