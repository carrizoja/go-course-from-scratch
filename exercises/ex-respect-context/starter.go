package main

import "context"

func Fetch(ctx context.Context, fn func() string) string {
	// TODO: return "" if ctx.Done() is already closed, else fn().
	return fn()
}
