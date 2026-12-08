package main

import "fmt"

var Version = "dev"
var Commit = "none"

func BuildInfo() string {
	// TODO: format version and commit.
	_ = fmt.Sprint
	return ""
}
