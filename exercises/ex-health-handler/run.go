package main

import (
	"fmt"
	"net/http"
)

func main() { mux := http.NewServeMux(); mux.HandleFunc("GET /health", HealthHandler); fmt.Println("route registered: GET /health") }
