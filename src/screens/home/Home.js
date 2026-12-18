import React, { Component } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";
import Card from "@mui/material/Card";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Header from "../../common/header/Header";
import HeroBanner from "../../common/home/HeroBanner";
import CategoryBar from "../../common/home/CategoryBar";
import HomeRCard from "../../common/home/HomeRCard";
import withRouter from "../../common/utils/withRouter";
import Footer from "../../common/footer/Footer";
import Config from "../../common/utils/Config";

class Home extends Component {
    constructor() {
        super();
        this.state = {
            restaurants: [],
            categories: [],
            cuisineCategories: [],
            activeCategories: [],
            loading: false,
            favoriteIds: new Set(),
            hoursMap: {},
            showOpenOnly: false,
        };
    }

    componentDidMount() {
        this.mounted = true;
        this.getRestaurants().then(() => this.fetchAllHours());
        this.getCategories();
        this.fetchCuisineCategories();
        this.fetchFavorites();
    }

    handleRestaurantNavigation = (restaurantId) => {
        this.props.navigate("/restaurant/" + restaurantId);
    };

    render() {
        return (
            <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
                <Header searchHandler={this.searchHandler} showSearch={false} />
                <HeroBanner searchHandler={this.searchHandler} />

                {this.state.cuisineCategories.length > 0 && (
                    <CategoryBar
                        categories={this.state.cuisineCategories}
                        activeCategories={this.state.activeCategories}
                        onCategoryClick={this.onCuisineClick}
                        onClearFilters={this.onClearCuisineFilters}
                    />
                )}

                <Box sx={{ px: { xs: 2, md: 4 }, py: 3 }}>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={this.state.showOpenOnly}
                                    onChange={(e) => this.setState({ showOpenOnly: e.target.checked })}
                                    size="small"
                                />
                            }
                            label={
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    Show only open restaurants
                                </Typography>
                            }
                        />
                    </Box>
                    {this.state.loading ? (
                        <Grid container spacing={3}>
                            {[1, 2, 3, 4].map((i) => (
                                <Grid item xs={12} sm={6} md={4} lg={3} key={i}>
                                    <Card sx={{ maxWidth: 320, mx: "auto" }}>
                                        <Skeleton
                                            variant="rectangular"
                                            height={200}
                                        />
                                        <Box sx={{ p: 2 }}>
                                            <Skeleton width="80%" />
                                            <Skeleton width="60%" />
                                        </Box>
                                    </Card>
                                </Grid>
                            ))}
                        </Grid>
                    ) : this.state.restaurants.length === 0 ? (
                        <Box sx={{ textAlign: "center", py: 8 }}>
                            <Typography
                                variant="h6"
                                color="text.secondary"
                                sx={{ fontWeight: 500 }}
                            >
                                No restaurant with the given name.
                            </Typography>
                        </Box>
                    ) : (
                        <Grid container spacing={3}>
                            {this.getFilteredRestaurants().map((restaurant) => (
                                <Grid
                                    item
                                    xs={12}
                                    sm={6}
                                    md={4}
                                    lg={3}
                                    key={restaurant.id}
                                >
                                    <HomeRCard
                                        restaurant={restaurant}
                                        handleRestaurantNavigation={
                                            this.handleRestaurantNavigation
                                        }
                                        showFavorite={this.isLoggedIn()}
                                        isFavorite={this.state.favoriteIds.has(restaurant.id)}
                                        onToggleFavorite={this.toggleFavorite}
                                        currentlyOpen={this.state.hoursMap[restaurant.id]}
                                    />
                                </Grid>
                            ))}
                        </Grid>
                    )}
                </Box>
                <Footer />
            </Box>
        );
    }

    getRestaurants = () => {
        const headers = { Accept: "application/json" };
        let url = this.props.baseUrl + "restaurant";
        this.setState({ loading: true });
        return fetch(url, { method: "GET", headers })
            .then((response) => {
                if (!response.ok) throw response;
                return response.json();
            })
            .then((jsonResponse) => {
                this.setState({
                    restaurants: jsonResponse.restaurants || [],
                    loading: false,
                }, () => this.fetchAllHours());
            })
            .catch((error) => {
                console.log("error fetching restaurants", error);
                this.setState({ restaurants: [], loading: false });
            });
    };

    getCategories = () => {
        const headers = { Accept: "application/json" };
        let url = this.props.baseUrl + "category";
        return fetch(url, { method: "GET", headers })
            .then((response) => {
                if (!response.ok) throw response;
                return response.json();
            })
            .then((jsonResponse) => {
                this.setState({ categories: jsonResponse.categories || [] });
            })
            .catch((error) => {
                console.log("error fetching categories", error);
            });
    };

    onCategoryClick = (category) => {
        if (category === null) {
            this.getRestaurants();
        } else {
            const headers = { Accept: "application/json" };
            let url =
                this.props.baseUrl + "restaurant/category/" + category.id;
            this.setState({ loading: true });
            fetch(url, { method: "GET", headers })
                .then((response) => {
                    if (!response.ok) throw response;
                    return response.json();
                })
                .then((jsonResponse) => {
                    this.setState({
                        restaurants: jsonResponse.restaurants || [],
                        loading: false,
                    }, () => this.fetchAllHours());
                })
                .catch((error) => {
                    console.log("error fetching by category", error);
                    this.setState({ restaurants: [], loading: false });
                });
        }
    };

    fetchCuisineCategories = () => {
        const endpoint = Config.endpoints.find((e) => e.name === "Cuisine Categories");
        if (!endpoint) return;
        const url = Config.endpointPrefix + endpoint.uri;
        fetch(url, { headers: { Accept: "application/json" } })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => {
                this.setState({ cuisineCategories: data.categories || [] });
            })
            .catch((error) => {
                console.log("error fetching cuisine categories", error);
            });
    };

    onCuisineClick = (cuisine) => {
        const current = [...this.state.activeCategories];
        const idx = current.indexOf(cuisine.id);
        if (idx === -1) {
            current.push(cuisine.id);
        } else {
            current.splice(idx, 1);
        }
        this.setState({ activeCategories: current }, () => {
            if (current.length === 0) {
                this.getRestaurants();
            } else {
                this.fetchRestaurantsByCuisine(current);
            }
        });
    };

    onClearCuisineFilters = () => {
        this.setState({ activeCategories: [] });
        this.getRestaurants();
    };

    fetchRestaurantsByCuisine = (cuisineIds) => {
        const headers = { Accept: "application/json" };
        const url = this.props.baseUrl + "restaurant?cuisine=" + cuisineIds.join(",");
        this.setState({ loading: true });
        fetch(url, { method: "GET", headers })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => {
                this.setState({
                    restaurants: data.restaurants || [],
                    loading: false,
                }, () => this.fetchAllHours());
            })
            .catch((error) => {
                console.log("error fetching by cuisine", error);
                this.setState({ restaurants: [], loading: false });
            });
    };

    isLoggedIn = () => sessionStorage.getItem("access-token") != null;

    fetchFavorites = () => {
        if (!this.isLoggedIn()) return;
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Customer Favorites").uri;
        fetch(uri, {
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + sessionStorage.getItem("access-token"),
            },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => {
                const ids = new Set((data.restaurants || []).map((r) => r.id));
                this.setState({ favoriteIds: ids });
            })
            .catch(() => {});
    };

    toggleFavorite = (restaurantId) => {
        if (!this.isLoggedIn()) return;
        const isFav = this.state.favoriteIds.has(restaurantId);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Customer Favorites").uri +
            "/" + restaurantId;
        fetch(uri, {
            method: isFav ? "DELETE" : "POST",
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + sessionStorage.getItem("access-token"),
            },
        })
            .then((r) => { if (!r.ok) throw r; })
            .then(() => {
                const updated = new Set(this.state.favoriteIds);
                if (isFav) updated.delete(restaurantId);
                else updated.add(restaurantId);
                this.setState({ favoriteIds: updated });
            })
            .catch(() => {});
    };

    fetchAllHours = () => {
        const restaurants = this.state.restaurants;
        if (!restaurants || restaurants.length === 0) return;
        const hoursEndpoint = Config.endpoints.find((e) => e.name === "Get Restaurant Hours");
        if (!hoursEndpoint) return;
        const promises = restaurants.map((r) =>
            fetch(
                Config.endpointPrefix + hoursEndpoint.uri.replace("{restaurantUuid}", r.id),
                { headers: { Accept: "application/json" } }
            )
                .then((res) => { if (!res.ok) throw res; return res.json(); })
                .then((data) => ({ id: r.id, currently_open: data.currently_open }))
                .catch(() => ({ id: r.id, currently_open: null }))
        );
        Promise.all(promises).then((results) => {
            const map = {};
            results.forEach((item) => { map[item.id] = item.currently_open; });
            this.setState({ hoursMap: map });
        });
    };

    getFilteredRestaurants = () => {
        if (!this.state.showOpenOnly) return this.state.restaurants;
        return this.state.restaurants.filter((r) =>
            this.state.hoursMap[r.id] === true
        );
    };

    searchHandler = (event) => {
        const headers = { Accept: "application/json" };
        let url =
            this.props.baseUrl + "restaurant/name/" + event.target.value;
        this.setState({ loading: true, activeCategories: [] });
        if (event.target.value === "") {
            this.getRestaurants();
        } else {
            return fetch(url, { method: "GET", headers })
                .then((response) => {
                    if (!response.ok) throw response;
                    return response.json();
                })
                .then((jsonResponse) => {
                    this.setState({
                        restaurants: jsonResponse.restaurants || [],
                        loading: false,
                    });
                })
                .catch((error) => {
                    console.log("error searching restaurants", error);
                    this.setState({ restaurants: [], loading: false });
                });
        }
    };
}

export default withRouter(Home);
