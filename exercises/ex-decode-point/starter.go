package main

import "encoding/json"

type Point struct {
	X int `json:"x"`
	Y int `json:"y"`
}

func DecodePoint(data []byte) (Point, error) {
	// TODO: unmarshal data.
	_ = json.Marshal
	return Point{}, nil
}
