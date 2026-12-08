package main

import "net/http"

func HealthHandler(w http.ResponseWriter, r *http.Request) {
	// TODO: 200 + JSON {"status":"ok"}.
	http.Error(w, "not implemented", http.StatusInternalServerError)
}
