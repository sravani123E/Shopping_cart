package main

import (
	"log"
	"shopping-cart/database"
	"shopping-cart/handlers"
	"shopping-cart/middleware"
	"shopping-cart/models"

	"github.com/gin-gonic/gin"
)

func main() {
	if err := database.InitDB(); err != nil {
		log.Fatal("Failed to initialize database:", err)
	}

	// Seed sample items if none exist
	var count int64
	database.DB.Model(&models.Item{}).Count(&count)
	if count == 0 {
		items := []models.Item{
			{Name: "Laptop", Description: "High-performance laptop", Price: 999.99},
			{Name: "Wireless Mouse", Description: "Ergonomic wireless mouse", Price: 29.99},
			{Name: "Keyboard", Description: "Mechanical keyboard", Price: 89.99},
			{Name: "Monitor", Description: "27-inch 4K monitor", Price: 399.99},
			{Name: "Headphones", Description: "Noise-cancelling headphones", Price: 149.99},
		}
		for _, item := range items {
			database.DB.Create(&item)
		}
		log.Println("Seeded sample items")
	}

	r := gin.Default()
	r.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "http://localhost:3000")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// Public routes
	r.POST("/users", handlers.CreateUser)
	r.GET("/users", handlers.ListUsers)
	r.POST("/users/login", handlers.Login)
	r.POST("/items", handlers.CreateItem)
	r.GET("/items", handlers.ListItems)

	// Protected routes (require token)
	protected := r.Group("/")
	protected.Use(middleware.AuthRequired())
	{
		protected.POST("/carts", handlers.CreateCart)
		protected.GET("/carts", handlers.ListCarts)
		protected.POST("/orders", handlers.CreateOrder)
		protected.GET("/orders", handlers.ListOrders)
	}

	log.Println("Server starting on :8080")
	r.Run(":8080")
}
