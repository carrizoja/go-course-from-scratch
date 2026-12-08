package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// hidden:ex-health-handler
func TestHealthHandler(t *testing.T) {
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	HealthHandler(rec, req)
	if rec.Code != 200 { t.Errorf("status = %d, want 200", rec.Code) }
	if !strings.Contains(rec.Body.String(), `"status":"ok"`) { t.Errorf("body = %q", rec.Body.String()) }
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" { t.Errorf("Content-Type = %q", ct) }
}
