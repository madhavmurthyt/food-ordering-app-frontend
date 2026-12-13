import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Rating from "@mui/material/Rating";
import Snackbar from "@mui/material/Snackbar";
import Chip from "@mui/material/Chip";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import Config from "../utils/Config";
import { isLoggedIn, getAccessToken } from "../utils/AuthGuard";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function DetailsRCard({ restaurant, onRatingUpdate }) {
    const [rated, setRated] = useState(false);
    const [snackOpen, setSnackOpen] = useState(false);
    const [snackMsg, setSnackMsg] = useState("");
    const [hoursData, setHoursData] = useState(null);
    const [showSchedule, setShowSchedule] = useState(false);

    useEffect(() => {
        if (!restaurant || !restaurant.id) return;
        const hoursEndpoint = Config.endpoints.find((e) => e.name === "Get Restaurant Hours");
        if (!hoursEndpoint) return;
        fetch(
            Config.endpointPrefix + hoursEndpoint.uri.replace("{restaurantUuid}", restaurant.id),
            { headers: { Accept: "application/json" } }
        )
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => setHoursData(data))
            .catch(() => {});
    }, [restaurant]);

    const handleRate = (event, newValue) => {
        if (!newValue) return;
        if (!isLoggedIn()) {
            setSnackMsg("Please login to rate!");
            setSnackOpen(true);
            return;
        }
        const uri =
            Config.endpointPrefix +
            "/api/restaurant/" +
            restaurant.id +
            "?customer_rating=" +
            newValue;
        fetch(uri, {
            method: "PUT",
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
        })
            .then((res) => {
                if (!res.ok) throw res;
                return res.json();
            })
            .then((data) => {
                setRated(true);
                setSnackMsg("Thanks for rating!");
                setSnackOpen(true);
                if (onRatingUpdate) {
                    onRatingUpdate(data.customer_rating, data.number_customers_rated);
                }
            })
            .catch(() => {
                setSnackMsg("Failed to submit rating. Please try again.");
                setSnackOpen(true);
            });
    };

    return (
        <Box
            sx={{
                position: "relative",
                height: { xs: 200, md: 280 },
                overflow: "hidden",
            }}
        >
            <Box
                component="img"
                src={restaurant.photo_URL}
                alt={restaurant.restaurant_name}
                sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                }}
            />
            <Box
                sx={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    background: "linear-gradient(transparent, rgba(0,0,0,0.8))",
                    p: { xs: 2, md: 3 },
                    color: "#fff",
                }}
            >
                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: 700,
                        fontSize: { xs: "1.5rem", md: "2rem" },
                    }}
                >
                    {restaurant.restaurant_name}
                </Typography>
                <Typography
                    variant="body2"
                    sx={{ opacity: 0.9, textTransform: "uppercase", mb: 1 }}
                >
                    {restaurant.address && restaurant.address.locality}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.8, mb: 1.5 }}>
                    {restaurant.categories &&
                        restaurant.categories
                            .map((c) => c.category_name)
                            .join(", ")}
                </Typography>
                <Box sx={{ display: "flex", gap: 3, alignItems: "center", flexWrap: "wrap" }}>
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                            bgcolor: "success.main",
                            borderRadius: "4px",
                            px: 1.5,
                            py: 0.25,
                        }}
                    >
                        <StarRoundedIcon sx={{ fontSize: 18 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {restaurant.customer_rating}
                        </Typography>
                        <Typography variant="caption">
                            ({restaurant.number_customers_rated})
                        </Typography>
                    </Box>
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.25,
                        }}
                    >
                        <CurrencyRupeeIcon sx={{ fontSize: 16 }} />
                        <Typography variant="body2">
                            {restaurant.average_price} for two
                        </Typography>
                    </Box>
                    {hoursData && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            <Chip
                                icon={<AccessTimeIcon sx={{ fontSize: 14, color: "inherit !important" }} />}
                                label={hoursData.currently_open ? "Open Now" : "Closed"}
                                size="small"
                                sx={{
                                    bgcolor: hoursData.currently_open ? "#4CAF50" : "#E23744",
                                    color: "#fff",
                                    fontWeight: 600,
                                    fontSize: "0.75rem",
                                    "& .MuiChip-icon": { color: "#fff" },
                                }}
                            />
                            <IconButton
                                size="small"
                                onClick={() => setShowSchedule((p) => !p)}
                                sx={{ color: "#fff", p: 0.5 }}
                            >
                                {showSchedule ? <ExpandLessIcon sx={{ fontSize: 18 }} /> : <ExpandMoreIcon sx={{ fontSize: 18 }} />}
                            </IconButton>
                        </Box>
                    )}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography variant="body2" sx={{ opacity: 0.9 }}>
                            {rated ? "Rated:" : "Rate:"}
                        </Typography>
                        <Rating
                            precision={0.5}
                            disabled={rated}
                            onChange={handleRate}
                            sx={{
                                "& .MuiRating-iconFilled": { color: "#FFB74D" },
                                "& .MuiRating-iconEmpty": { color: "rgba(255,255,255,0.4)" },
                            }}
                        />
                    </Box>
                </Box>
                {hoursData && hoursData.hours && (
                    <Collapse in={showSchedule}>
                        <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", gap: 1 }}>
                            {[...hoursData.hours].sort((a, b) => a.day_of_week - b.day_of_week).map((h) => (
                                <Box
                                    key={h.day_of_week}
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1,
                                        bgcolor: "rgba(255,255,255,0.15)",
                                        borderRadius: 1,
                                        px: 1.5,
                                        py: 0.5,
                                    }}
                                >
                                    <Typography variant="caption" sx={{ fontWeight: 600, minWidth: 30 }}>
                                        {DAY_NAMES[h.day_of_week].substring(0, 3)}
                                    </Typography>
                                    <Typography variant="caption">
                                        {h.is_closed ? "Closed" : `${h.open_time} - ${h.close_time}`}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Collapse>
                )}
            </Box>
            <Snackbar
                open={snackOpen}
                autoHideDuration={3000}
                onClose={() => setSnackOpen(false)}
                message={snackMsg}
            />
        </Box>
    );
}
