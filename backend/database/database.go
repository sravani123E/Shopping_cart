package database

import (
	"shopping-cart/models"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

var DB *gorm.DB

func InitDB() error {
	return InitDBWithDSN("shopping_cart.db")
}

func InitDBWithDSN(dsn string) error {
	var err error
	DB, err = gorm.Open(sqlite.Open(dsn), &gorm.Config{})
	if err != nil {
		return err
	}

	return DB.AutoMigrate(
		&models.User{},
		&models.Item{},
		&models.Cart{},
		&models.CartItem{},
		&models.Order{},
		&models.OrderItem{},
	)
}

func ResetDB() {
	if DB != nil {
		DB.Migrator().DropTable(
			&models.OrderItem{},
			&models.Order{},
			&models.CartItem{},
			&models.Cart{},
			&models.Item{},
			&models.User{},
		)
		DB.AutoMigrate(
			&models.User{},
			&models.Item{},
			&models.Cart{},
			&models.CartItem{},
			&models.Order{},
			&models.OrderItem{},
		)
	}
}
