package main

import (
	"context"
	"testing"
)

// hidden:ex-respect-context
func TestFetch(t *testing.T) {
	called := false
	fn := func() string { called = true; return "data" }
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if got := Fetch(ctx, fn); got != "" || called { t.Errorf("cancelled: got %q called=%v, want empty,false", got, called) }
	if got := Fetch(context.Background(), fn); got != "data" || !called { t.Errorf("live: got %q called=%v, want data,true", got, called) }
}
