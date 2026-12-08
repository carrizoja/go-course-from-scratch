package main

import (
	"context"
	"time"
)

func Fetch(ctx context.Context, fn func() string) string {
	_ = time.Now
	select {
	case <-ctx.Done():
		return ""
	default:
		return fn()
	}
}
