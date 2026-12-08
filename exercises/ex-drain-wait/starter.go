package main

func WaitDrain(done <-chan struct{}) string {
	// TODO: select on done.
	return "waiting"
}
