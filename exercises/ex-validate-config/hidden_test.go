package main

import "testing"

// hidden:ex-validate-config
func TestValidateConfig(t *testing.T) {
	if err := (Config{Addr: ":8080", Port: 8080}).Validate(); err != nil { t.Errorf("valid config err = %v", err) }
	if err := (Config{Port: 8080}).Validate(); err == nil { t.Error("empty addr: want error") }
	if err := (Config{Addr: ":8080", Port: 0}).Validate(); err == nil { t.Error("port 0: want error") }
}
