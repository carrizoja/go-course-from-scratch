package main

import "errors"

type Config struct { Addr string; Port int }

func (c Config) Validate() error {
	if c.Addr == "" { return errors.New("addr is required") }
	if c.Port < 1 || c.Port > 65535 { return errors.New("port out of range 1-65535") }
	return nil
}
