package main

func ElectionWinner(votes []string, quorum int) string {
	counts := map[string]int{}
	for _, v := range votes {
		counts[v]++
		if counts[v] >= quorum { return v }
	}
	return ""
}
