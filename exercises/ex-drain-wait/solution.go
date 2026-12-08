package main

func WaitDrain(done <-chan struct{}) string {
	select {
	case <-done:
		return "drained"
	default:
		return "waiting"
	}
}
