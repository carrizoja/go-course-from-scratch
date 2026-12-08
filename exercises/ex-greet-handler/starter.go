package main

import "net/http"

func GreetHandler(w http.ResponseWriter, r *http.Request) {
	// TODO: read ?name= (default "world") and write the greeting.
	_, _ = w.Write([]byte("hello"))
}
