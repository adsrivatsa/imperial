package pgstore

import (
	"context"
	"errors"
	"log"
	"os"
	"sync"

	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	pool     *pgxpool.Pool
	poolOnce sync.Once
	poolErr  error
)

func GetPool() (*pgxpool.Pool, error) {
	poolOnce.Do(func() {
		dsn := os.Getenv("DATABASE_URL")
		if dsn == "" {
			poolErr = errors.New("DATABASE_URL environment variable is not set")
			return
		}

		cfg, err := pgxpool.ParseConfig(dsn)
		if err != nil {
			poolErr = err
			return
		}
		cfg.MaxConns = 10

		p, err := pgxpool.NewWithConfig(context.Background(), cfg)
		if err != nil {
			poolErr = err
			return
		}

		if err := p.Ping(context.Background()); err != nil {
			p.Close()
			poolErr = err
			return
		}

		log.Println("Connected to PostgreSQL!")
		pool = p
	})

	return pool, poolErr
}

func MustPool() *pgxpool.Pool {
	p, err := GetPool()
	if err != nil {
		log.Fatal(err)
	}
	return p
}

func Disconnect() {
	if pool != nil {
		pool.Close()
		log.Println("Connection to PostgreSQL closed.")
	}
}
