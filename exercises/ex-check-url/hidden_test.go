package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// hidden:ex-check-url
func TestStatusOf(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(201) }))
	defer srv.Close()
	code, err := StatusOf(srv.Client(), srv.URL)
	if err != nil || code != 201 { t.Errorf("StatusOf = %d,%v want 201,nil", code, err) }
}
