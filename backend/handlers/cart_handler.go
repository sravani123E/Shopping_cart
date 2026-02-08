package handlers

import (
	"net/http"
	"shopping-cart/database"
	"shopping-cart/models"

	"github.com/gin-gonic/gin"
)

type AddToCartInput struct {
	ItemID uint `json:"item_id" binding:"required"`
}

func CreateCart(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var input AddToCartInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if item exists
	var item models.Item
	if err := database.DB.First(&item, input.ItemID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	// Get or create cart for user (single cart per user)
	var cart models.Cart
	err := database.DB.Where("user_id = ?", userID).FirstOrCreate(&cart, models.Cart{UserID: userID.(uint)}).Error
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Add item to cart
	cartItem := models.CartItem{
		CartID: cart.ID,
		ItemID: input.ItemID,
	}
	if err := database.DB.Create(&cartItem).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Load cart with items for response
	database.DB.Preload("CartItems.Item").First(&cart, cart.ID)

	c.JSON(http.StatusCreated, cart)
}

func ListCarts(c *gin.Context) {
	userID, _ := c.Get("user_id")

	var carts []models.Cart
	database.DB.Preload("CartItems.Item").Where("user_id = ?", userID).Find(&carts)
	c.JSON(http.StatusOK, carts)
}
