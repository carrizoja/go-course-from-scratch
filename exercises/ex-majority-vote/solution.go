package main

func Majority(votes []string) string {
	counts := map[string]int{}
	for _, v := range votes { counts[v]++ }
	for v, c := range counts {
		if c*2 > len(votes) { return v }
	}
	return ""
}
