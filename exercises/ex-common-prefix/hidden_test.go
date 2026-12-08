package main

import "testing"

// hidden:ex-common-prefix
func TestCommonPrefix(t *testing.T) {
	if got := CommonPrefix([]string{"a","b","c"}, []string{"a","b","x"}); got != 2 { t.Errorf("got %d want 2", got) }
	if got := CommonPrefix([]string{"a"}, []string{"b"}); got != 0 { t.Errorf("got %d want 0", got) }
	if got := CommonPrefix([]string{"a","b"}, []string{"a","b"}); got != 2 { t.Errorf("got %d want 2", got) }
}
