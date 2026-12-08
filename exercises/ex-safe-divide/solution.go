package main

func SafeDivide(a, b int) (result int, ok bool) {
	defer func() {
		if recover() != nil { result, ok = 0, false }
	}()
	return a / b, true
}
