package main

import "errors"

type Config struct { Addr string; Port int }

func (c Config) Validate() error {
	// TODO: check Addr and Port.
	_ = errors.New
	return nil
}
