package main

import "io"

func CountBytes(r io.Reader) (int64, error) {
	return io.Copy(io.Discard, r)
}
