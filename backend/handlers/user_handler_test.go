package handlers_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"shopping-cart/database"
	"shopping-cart/handlers"
	"shopping-cart/models"

	"github.com/gin-gonic/gin"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("User Handlers", func() {
	var router *gin.Engine

	BeforeEach(func() {
		gin.SetMode(gin.TestMode)
		database.InitDBWithDSN(":memory:")
		database.ResetDB()

		router = gin.New()
		router.POST("/users", handlers.CreateUser)
		router.POST("/users/login", handlers.Login)
	})

	Context("CreateUser", func() {
		It("creates a new user", func() {
			body, _ := json.Marshal(map[string]string{
				"username": "testuser",
				"password": "password123",
			})
			req := httptest.NewRequest("POST", "/users", bytes.NewBuffer(body))
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			Expect(w.Code).To(Equal(http.StatusCreated))
			var resp map[string]interface{}
			json.Unmarshal(w.Body.Bytes(), &resp)
			Expect(resp["username"]).To(Equal("testuser"))
			Expect(resp["id"]).NotTo(BeNil())
		})
	})

	Context("Login", func() {
		BeforeEach(func() {
			user := models.User{Username: "loginuser", Password: "secret"}
			database.DB.Create(&user)
		})

		It("returns token on valid credentials", func() {
			body, _ := json.Marshal(map[string]string{
				"username": "loginuser",
				"password": "secret",
			})
			req := httptest.NewRequest("POST", "/users/login", bytes.NewBuffer(body))
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			Expect(w.Code).To(Equal(http.StatusOK))
			var resp map[string]interface{}
			json.Unmarshal(w.Body.Bytes(), &resp)
			Expect(resp["token"]).NotTo(BeNil())
		})

		It("returns 401 on invalid password", func() {
			body, _ := json.Marshal(map[string]string{
				"username": "loginuser",
				"password": "wrong",
			})
			req := httptest.NewRequest("POST", "/users/login", bytes.NewBuffer(body))
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			Expect(w.Code).To(Equal(http.StatusUnauthorized))
		})
	})
})
