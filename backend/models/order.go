package models

import "gorm.io/gorm"

type Order struct {
	gorm.Model
	UserID      uint        `gorm:"not null" json:"user_id"`
	CartID      uint        `gorm:"not null" json:"cart_id"`
	User        User        `gorm:"foreignKey:UserID" json:"-"`
	OrderItems  []OrderItem `json:"order_items"`
}

type OrderItem struct {
	gorm.Model
	OrderID uint `gorm:"not null" json:"order_id"`
	ItemID  uint `gorm:"not null" json:"item_id"`
	Order   Order `gorm:"foreignKey:OrderID" json:"-"`
	Item    Item  `gorm:"foreignKey:ItemID" json:"item"`
}
