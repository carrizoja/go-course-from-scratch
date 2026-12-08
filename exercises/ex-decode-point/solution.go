package main

import "encoding/json"

type Point struct {
	X int `json:"x"`
	Y int `json:"y"`
}

func DecodePoint(data []byte) (Point, error) {
	var p Point
	err := json.Unmarshal(data, &p)
	return p, err
}
