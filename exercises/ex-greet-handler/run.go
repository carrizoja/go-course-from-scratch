package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
)

func main() { rec := httptest.NewRecorder(); GreetHandler(rec, httptest.NewRequest("GET", "/greet?name=Ana", nil)); fmt.Println(rec.Body.String()) }
