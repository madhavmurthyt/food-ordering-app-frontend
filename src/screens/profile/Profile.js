import React, { Component } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Header from "../../common/header/Header";
import OrderHistory from "../../common/profile/OrderHistory";
import AddressManager from "../../common/profile/AddressManager";
import Notification from "../../common/notification/Notification";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import Chip from "@mui/material/Chip";
import GoogleIcon from "@mui/icons-material/Google";
import FacebookIcon from "@mui/icons-material/Facebook";
import AppleIcon from "@mui/icons-material/Apple";
import EmailIcon from "@mui/icons-material/Email";
import Config from "../../common/utils/Config";
import { GetEndpointURI, GetHttpHeaders, CallApi } from "../../common/utils/ApiHelper";
import withRouter from "../../common/utils/withRouter";
import Footer from "../../common/footer/Footer";
import { isLoggedIn } from "../../common/utils/AuthGuard";
import HomeRCard from "../../common/home/HomeRCard";

class Profile extends Component {
    constructor(props) {
        super(props);
        this.state = {
            activeTab: 0,
            orders: [],
            addresses: [],
            firstName: sessionStorage.getItem("first-name") || "",
            lastName: "",
            editFirstName: "",
            editLastName: "",
            oldPassword: "",
            newPassword: "",
            confirmPassword: "",
            messageText: null,
            notificationOpen: false,
            favorites: [],
            favoritesLoading: false,
            authProvider: sessionStorage.getItem("auth-provider") || null,
        };
    }

    componentDidMount() {
        if (!isLoggedIn()) {
            this.props.navigate("/login");
            return;
        }
        this.fetchOrders();
        this.fetchAddresses();
        this.fetchFavorites();
        this.fetchProfile();
    }

    fetchProfile = () => {
        const uri = Config.endpointPrefix + "/api/customer";
        fetch(uri, {
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + sessionStorage.getItem("access-token"),
            },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => {
                if (data.auth_provider) {
                    this.setState({ authProvider: data.auth_provider });
                    sessionStorage.setItem("auth-provider", data.auth_provider);
                }
            })
            .catch(() => {});
    };

    fetchOrders = () => {
        const headers = {
            Accept: "application/json",
            authorization: "Bearer " + sessionStorage.getItem("access-token"),
        };
        let uri = Config.endpointPrefix + "/api/order";
        fetch(uri, { method: "GET", headers })
            .then((r) => r.json())
            .then((data) => {
                this.setState({ orders: data.orders || [] });
            })
            .catch(() => {});
    };

    fetchAddresses = () => {
        CallApi(
            GetEndpointURI("Get Addresses"),
            GetHttpHeaders("GET", "Bearer " + sessionStorage.getItem("access-token")),
            (result, response) => {
                this.setState({ addresses: result ? response.addresses || [] : [] });
            }
        );
    };

    handleDeleteAddress = (addressId) => {
        const headers = {
            Accept: "application/json",
            authorization: "Bearer " + sessionStorage.getItem("access-token"),
        };
        let uri = Config.endpointPrefix + "/api/address/" + addressId;
        fetch(uri, { method: "DELETE", headers })
            .then((r) => {
                if (r.ok) {
                    this.showNotification("Address deleted successfully!");
                    this.fetchAddresses();
                } else {
                    this.showNotification("Unable to delete address.");
                }
            })
            .catch(() => this.showNotification("Unable to delete address."));
    };

    handleUpdateName = () => {
        if (!this.state.editFirstName) {
            this.showNotification("First name is required.");
            return;
        }
        const headers = {
            Accept: "application/json",
            "Content-Type": "application/json",
            authorization: "Bearer " + sessionStorage.getItem("access-token"),
        };
        const body = JSON.stringify({
            first_name: this.state.editFirstName,
            last_name: this.state.editLastName,
        });
        let uri = Config.endpointPrefix + "/api/customer";
        fetch(uri, { method: "PUT", headers, body })
            .then((r) => {
                if (r.ok) {
                    sessionStorage.setItem("first-name", this.state.editFirstName);
                    this.setState({ firstName: this.state.editFirstName });
                    this.showNotification("Name updated successfully!");
                    return r.json();
                } else {
                    throw r;
                }
            })
            .catch(() => this.showNotification("Unable to update name."));
    };

    handleChangePassword = () => {
        if (!this.state.oldPassword || !this.state.newPassword) {
            this.showNotification("All password fields are required.");
            return;
        }
        if (this.state.newPassword !== this.state.confirmPassword) {
            this.showNotification("New passwords do not match.");
            return;
        }
        const headers = {
            Accept: "application/json",
            "Content-Type": "application/json",
            authorization: "Bearer " + sessionStorage.getItem("access-token"),
        };
        const body = JSON.stringify({
            old_password: this.state.oldPassword,
            new_password: this.state.newPassword,
        });
        let uri = Config.endpointPrefix + "/api/customer/password";
        fetch(uri, { method: "PUT", headers, body })
            .then((r) => {
                if (r.ok) {
                    this.setState({ oldPassword: "", newPassword: "", confirmPassword: "" });
                    this.showNotification("Password changed successfully!");
                    return r.json();
                } else {
                    throw r;
                }
            })
            .catch(() => this.showNotification("Unable to change password. Check your old password."));
    };

    fetchFavorites = () => {
        this.setState({ favoritesLoading: true });
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Customer Favorites").uri;
        fetch(uri, {
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + sessionStorage.getItem("access-token"),
            },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => this.setState({ favorites: data.restaurants || [], favoritesLoading: false }))
            .catch(() => this.setState({ favorites: [], favoritesLoading: false }));
    };

    removeFavorite = (restaurantId) => {
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Customer Favorites").uri +
            "/" + restaurantId;
        fetch(uri, {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + sessionStorage.getItem("access-token"),
            },
        })
            .then((r) => { if (!r.ok) throw r; })
            .then(() => {
                this.setState((prev) => ({
                    favorites: prev.favorites.filter((f) => f.id !== restaurantId),
                }));
                this.showNotification("Removed from favorites.");
            })
            .catch(() => this.showNotification("Failed to remove favorite."));
    };

    showNotification = (message) =>
        this.setState({ messageText: message, notificationOpen: true });
    closeNotification = () =>
        this.setState({ messageText: null, notificationOpen: false });

    render() {
        const firstName = this.state.firstName;
        const initial = firstName ? firstName.charAt(0).toUpperCase() : "?";

        return (
            <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
                <Header showSearch={false} />

                {/* Profile Header */}
                <Box
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        py: 4,
                        bgcolor: "background.paper",
                    }}
                >
                    <Avatar
                        sx={{
                            width: 80,
                            height: 80,
                            fontSize: 32,
                            fontWeight: 700,
                            bgcolor: "primary.main",
                            mb: 1.5,
                        }}
                    >
                        {initial}
                    </Avatar>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                        {firstName}
                    </Typography>
                </Box>

                {/* Tabs */}
                <Box sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
                    <Tabs
                        value={this.state.activeTab}
                        onChange={(e, v) => this.setState({ activeTab: v })}
                        centered
                        textColor="primary"
                        indicatorColor="primary"
                    >
                        <Tab label="Orders" sx={{ textTransform: "none" }} />
                        <Tab label="Favorites" sx={{ textTransform: "none" }} />
                        <Tab label="Addresses" sx={{ textTransform: "none" }} />
                        <Tab label="Settings" sx={{ textTransform: "none" }} />
                    </Tabs>
                </Box>

                <Box sx={{ maxWidth: 800, mx: "auto", px: 2, py: 3 }}>
                    {/* Orders Tab */}
                    {this.state.activeTab === 0 && (
                        <OrderHistory orders={this.state.orders} />
                    )}

                    {/* Favorites Tab */}
                    {this.state.activeTab === 1 && (
                        this.state.favoritesLoading ? (
                            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                                <CircularProgress />
                            </Box>
                        ) : this.state.favorites.length === 0 ? (
                            <Box sx={{ textAlign: "center", py: 8 }}>
                                <Typography variant="h6" sx={{ color: "text.secondary" }}>
                                    No favorites yet. Heart a restaurant on the home page!
                                </Typography>
                            </Box>
                        ) : (
                            <Grid container spacing={3}>
                                {this.state.favorites.map((restaurant) => (
                                    <Grid item xs={12} sm={6} md={4} key={restaurant.id}>
                                        <HomeRCard
                                            restaurant={restaurant}
                                            handleRestaurantNavigation={(id) =>
                                                this.props.navigate("/restaurant/" + id)
                                            }
                                            showFavorite
                                            isFavorite
                                            onToggleFavorite={this.removeFavorite}
                                        />
                                    </Grid>
                                ))}
                            </Grid>
                        )
                    )}

                    {/* Addresses Tab */}
                    {this.state.activeTab === 2 && (
                        <AddressManager
                            addresses={this.state.addresses}
                            onDeleteAddress={this.handleDeleteAddress}
                        />
                    )}

                    {/* Settings Tab */}
                    {this.state.activeTab === 3 && (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 4, py: 2 }}>
                            {/* Update Name */}
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                    Update Name
                                </Typography>
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 400 }}>
                                    <TextField
                                        label="First Name"
                                        variant="outlined"
                                        size="small"
                                        required
                                        value={this.state.editFirstName}
                                        onChange={(e) =>
                                            this.setState({ editFirstName: e.target.value })
                                        }
                                    />
                                    <TextField
                                        label="Last Name"
                                        variant="outlined"
                                        size="small"
                                        value={this.state.editLastName}
                                        onChange={(e) =>
                                            this.setState({ editLastName: e.target.value })
                                        }
                                    />
                                    <Button
                                        variant="contained"
                                        color="primary"
                                        onClick={this.handleUpdateName}
                                        sx={{ alignSelf: "flex-start" }}
                                    >
                                        Save
                                    </Button>
                                </Box>
                            </Box>

                            <Divider />

                            {/* Change Password */}
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                    Change Password
                                </Typography>
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 400 }}>
                                    <TextField
                                        label="Current Password"
                                        variant="outlined"
                                        size="small"
                                        type="password"
                                        required
                                        value={this.state.oldPassword}
                                        onChange={(e) =>
                                            this.setState({ oldPassword: e.target.value })
                                        }
                                    />
                                    <TextField
                                        label="New Password"
                                        variant="outlined"
                                        size="small"
                                        type="password"
                                        required
                                        value={this.state.newPassword}
                                        onChange={(e) =>
                                            this.setState({ newPassword: e.target.value })
                                        }
                                    />
                                    <TextField
                                        label="Confirm New Password"
                                        variant="outlined"
                                        size="small"
                                        type="password"
                                        required
                                        value={this.state.confirmPassword}
                                        onChange={(e) =>
                                            this.setState({ confirmPassword: e.target.value })
                                        }
                                    />
                                    <Button
                                        variant="contained"
                                        color="primary"
                                        onClick={this.handleChangePassword}
                                        sx={{ alignSelf: "flex-start" }}
                                    >
                                        Change Password
                                    </Button>
                                </Box>
                            </Box>

                            <Divider />

                            {/* Linked Auth Providers */}
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                    Linked Sign-in Method
                                </Typography>
                                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                                    {(!this.state.authProvider || this.state.authProvider === "EMAIL") && (
                                        <Chip icon={<EmailIcon />} label="Email / Password" color="primary" variant="outlined" />
                                    )}
                                    {this.state.authProvider === "GOOGLE" && (
                                        <Chip icon={<GoogleIcon />} label="Google" sx={{ borderColor: "#4285F4", color: "#4285F4" }} variant="outlined" />
                                    )}
                                    {this.state.authProvider === "FACEBOOK" && (
                                        <Chip icon={<FacebookIcon />} label="Facebook" sx={{ borderColor: "#1877F2", color: "#1877F2" }} variant="outlined" />
                                    )}
                                    {this.state.authProvider === "APPLE" && (
                                        <Chip icon={<AppleIcon />} label="Apple" sx={{ borderColor: "#000", color: "#000" }} variant="outlined" />
                                    )}
                                </Box>
                            </Box>
                        </Box>
                    )}
                </Box>

                <Notification
                    messageText={this.state.messageText}
                    open={this.state.notificationOpen}
                    onClose={this.closeNotification}
                />
                <Footer />
            </Box>
        );
    }
}

export default withRouter(Profile);
