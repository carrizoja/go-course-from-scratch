package main

import "net/http"

func StatusOf(client *http.Client, url string) (int, error) {
	resp, err := client.Get(url)
	if err != nil { return 0, err }
	defer resp.Body.Close()
	return resp.StatusCode, nil
}
