package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
)

func main() { srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {})); defer srv.Close(); code, _ := StatusOf(srv.Client(), srv.URL); fmt.Println(code) }
