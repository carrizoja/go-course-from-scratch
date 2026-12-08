package main

import "fmt"

var Version = "dev"
var Commit = "none"

func BuildInfo() string { return fmt.Sprintf("version=%s commit=%s", Version, Commit) }
