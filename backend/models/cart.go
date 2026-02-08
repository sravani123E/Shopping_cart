package models

import "gorm.io/gorm"

type Cart struct {
	gorm.Model
	UserID    uint       `gorm:"uniqueIndex;not null" json:"user_id"`
	User      User       `gorm:"foreignKey:UserID" json:"-"`
	CartItems []CartItem `json:"cart_items"`
}

type CartItem struct {
	gorm.Model
	CartID uint `gorm:"not null" json:"cart_id"`
	ItemID uint `gorm:"not null" json:"item_id"`
	Cart   Cart `gorm:"foreignKey:CartID" json:"-"`
	Item   Item `gorm:"foreignKey:ItemID" json:"item"`
}
