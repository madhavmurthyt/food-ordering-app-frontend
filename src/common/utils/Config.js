var Config = {
    "endpointPrefix": process.env.REACT_APP_API_URL || "http://localhost:8080",
    "endpoints":
        [
            {
                "name": "Get Addresses",
                "uri": "/api/address/customer"
            },
            {
                "name": "Get States",
                "uri": "/api/states"
            },
            {
                "name": "Save Address",
                "uri": "/api/address"
            },
            {
                "name": "Get Payment Modes",
                "uri": "/api/payment"
            },
            {
                "name": "Save Order",
                "uri": "/api/order"
            },
            {
                "name" : "Login",
                "uri" : "/api/customer/login"
            },
            {
                "name" : "Sign up",
                "uri" : "/api/customer/signup"
            },
            {
                "name": "Get Orders",
                "uri": "/api/order"
            },
            {
                "name": "Update Customer",
                "uri": "/api/customer"
            },
            {
                "name": "Change Password",
                "uri": "/api/customer/password"
            },
            {
                "name": "Delete Address",
                "uri": "/api/address"
            },
            {
                "name": "Google Login",
                "uri": "/api/customer/google-login"
            },
            {
                "name": "Admin Dashboard",
                "uri": "/api/admin/dashboard"
            },
            {
                "name": "Admin Users",
                "uri": "/api/admin/users"
            },
            {
                "name": "Admin User Role",
                "uri": "/api/admin/users"
            },
            {
                "name": "Admin Restaurants",
                "uri": "/api/admin/restaurants"
            },
            {
                "name": "Admin Restaurant Status",
                "uri": "/api/admin/restaurants"
            },
            {
                "name": "Admin Orders",
                "uri": "/api/admin/orders"
            },
            {
                "name": "Admin Create Restaurant",
                "uri": "/api/admin/restaurants"
            },
            {
                "name": "Admin Restaurant Items",
                "uri": "/api/admin/restaurants"
            },
            {
                "name": "Get Categories",
                "uri": "/api/category"
            },
            {
                "name": "Admin Generate Invite",
                "uri": "/api/admin/restaurants"
            },
            {
                "name": "Validate Invite",
                "uri": "/api/invite"
            },
            {
                "name": "Claim Invite",
                "uri": "/api/invite"
            },
            {
                "name": "Owner My Restaurants",
                "uri": "/api/restaurant/mine"
            },
            {
                "name": "Owner Create Restaurant",
                "uri": "/api/restaurant"
            },
            {
                "name": "Owner Restaurant",
                "uri": "/api/restaurant"
            },
            {
                "name": "Owner Restaurant Item",
                "uri": "/api/restaurant"
            },
            {
                "name": "Order Status",
                "uri": "/api/order"
            },
            {
                "name": "Customer Favorites",
                "uri": "/api/customer/favorites"
            },
            {
                "name": "Admin Import Restaurants",
                "uri": "/api/admin/restaurants/import"
            },
            {
                "name": "Guest Order",
                "uri": "/api/order/guest"
            },
            {
                "name": "Owner Edit Restaurant",
                "uri": "/api/restaurant/{uuid}"
            },
            {
                "name": "Owner Restaurant Orders",
                "uri": "/api/restaurant/{uuid}/orders"
            },
            {
                "name": "Forgot Password",
                "uri": "/api/auth/forgot-password"
            },
            {
                "name": "Reset Password",
                "uri": "/api/auth/reset-password"
            },
            {
                "name": "Facebook Login",
                "uri": "/api/customer/facebook-login"
            },
            {
                "name": "Apple Login",
                "uri": "/api/customer/apple-login"
            },
            {
                "name": "Owner Restaurant Hours",
                "uri": "/api/owner/restaurants/{restaurantUuid}/hours"
            },
            {
                "name": "Get Restaurant Hours",
                "uri": "/api/restaurants/{restaurantUuid}/hours"
            },
            {
                "name": "Owner Menu Item Image",
                "uri": "/api/owner/menu-items/{itemId}/image"
            },
            {
                "name": "Serve Image",
                "uri": "/api/images"
            },
            {
                "name": "Customer Orders",
                "uri": "/api/customer/orders"
            },
            {
                "name": "Customer Order Detail",
                "uri": "/api/customer/orders"
            },
            {
                "name": "Cuisine Categories",
                "uri": "/api/categories"
            }
        ]
}

export default Config;