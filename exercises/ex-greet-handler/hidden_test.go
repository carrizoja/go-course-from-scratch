package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// hidden:ex-greet-handler
func TestGreetHandler(t *testing.T) {
	cases := []struct{ url, want string }{ {"/greet?name=Ana", "hello, Ana"}, {"/greet", "hello, world"} }
	for _, c := range cases {
		rec := httptest.NewRecorder()
		GreetHandler(rec, httptest.NewRequest(http.MethodGet, c.url, nil))
		if rec.Code != 200 || rec.Body.String() != c.want { t.Errorf("%s: got %d %q, want 200 %q", c.url, rec.Code, rec.Body.String(), c.want) }
	}
}
