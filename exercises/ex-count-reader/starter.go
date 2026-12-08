package main

import "io"

func CountBytes(r io.Reader) (int64, error) {
	// TODO: count the bytes.
	_ = io.Discard
	return 0, nil
}
