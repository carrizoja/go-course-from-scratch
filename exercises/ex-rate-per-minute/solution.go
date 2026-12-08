package main

func RatePerMinute(total int, minutes float64) float64 {
	if minutes <= 0 { return 0 }
	return float64(total) / minutes
}
