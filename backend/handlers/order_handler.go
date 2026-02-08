package handlers

import (
	"net/http"
	"shopping-cart/database"
	"shopping-cart/models"

	"github.com/gin-gonic/gin"
)

type CreateOrderInput struct {
	CartID uint `json:"cart_id" binding:"required"`
}

func CreateOrder(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var input CreateOrderInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify cart belongs to user
	var cart models.Cart
	if err := database.DB.Preload("CartItems").Where("id = ? AND user_id = ?", input.CartID, userID).First(&cart).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Cart not found"})
		return
	}

	if len(cart.CartItems) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cart is empty"})
		return
	}

	// Create order
	order := models.Order{
		UserID: userID.(uint),
		CartID: cart.ID,
	}
	if err := database.DB.Create(&order).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Copy cart items to order items
	for _, ci := range cart.CartItems {
		orderItem := models.OrderItem{
			OrderID: order.ID,
			ItemID:  ci.ItemID,
		}
		database.DB.Create(&orderItem)
	}

	// Clear the cart
	database.DB.Where("cart_id = ?", cart.ID).Delete(&models.CartItem{})

	// Load order with items
	database.DB.Preload("OrderItems.Item").First(&order, order.ID)

	c.JSON(http.StatusCreated, order)
}

func ListOrders(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var orders []models.Order
	database.DB.Preload("OrderItems.Item").Where("user_id = ?", userID).Find(&orders)
	c.JSON(http.StatusOK, orders)
}
