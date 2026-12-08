package main

func BuildUserQuery(id int) (string, []any) {
	return "SELECT id, name FROM users WHERE id = $1", []any{id}
}
