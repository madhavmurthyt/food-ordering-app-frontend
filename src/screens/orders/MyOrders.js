import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Pagination from "@mui/material/Pagination";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import IconButton from "@mui/material/IconButton";
import Close from "@mui/icons-material/Close";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ReplayIcon from "@mui/icons-material/Replay";
import Header from "../../common/header/Header";
import Footer from "../../common/footer/Footer";
import Config from "../../common/utils/Config";
import { getAccessToken, isLoggedIn } from "../../common/utils/AuthGuard";

const STATUS_COLORS = {
    PLACED: "info",
    CONFIRMED: "info",
    PREPARING: "warning",
    OUT_FOR_DELIVERY: "warning",
    DELIVERED: "success",
    CANCELLED: "error",
};

function formatDate(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatStatus(status) {
    if (!status) return "";
    return status.replace(/_/g, " ");
}

export default function MyOrders() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [snackMessage, setSnackMessage] = useState(null);

    const fetchOrders = useCallback(
        (pageNum) => {
            setLoading(true);
            const uri =
                Config.endpointPrefix +
                Config.endpoints.find((e) => e.name === "Customer Orders").uri +
                "?page=" +
                (pageNum - 1) +
                "&size=10";
            fetch(uri, {
                headers: {
                    Accept: "application/json",
                    authorization: "Bearer " + getAccessToken(),
                },
            })
                .then((r) => {
                    if (!r.ok) throw r;
                    return r.json();
                })
                .then((data) => {
                    setOrders(data.orders || []);
                    setTotalPages(data.total_pages || 1);
                    setLoading(false);
                })
                .catch(() => {
                    setOrders([]);
                    setLoading(false);
                });
        },
        []
    );

    useEffect(() => {
        if (!isLoggedIn()) {
            navigate("/login");
            return;
        }
        fetchOrders(page);
    }, [page, fetchOrders, navigate]);

    const handlePageChange = (event, value) => {
        setPage(value);
        setSelectedOrder(null);
    };

    const fetchOrderDetail = (orderId) => {
        setDetailLoading(true);
        const uri =
            Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Customer Order Detail").uri +
            "/" +
            orderId;
        fetch(uri, {
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
        })
            .then((r) => {
                if (!r.ok) throw r;
                return r.json();
            })
            .then((data) => {
                setSelectedOrder(data);
                setDetailLoading(false);
            })
            .catch(() => {
                setSnackMessage("Unable to load order details.");
                setDetailLoading(false);
            });
    };

    const handleReorder = (order) => {
        const restaurantId = order.restaurant_id;
        if (!restaurantId) {
            setSnackMessage("Cannot re-order: restaurant info unavailable.");
            return;
        }
        const url =
            Config.endpointPrefix + "/api/restaurant/" + restaurantId;
        fetch(url, {
            headers: { Accept: "application/json" },
        })
            .then((r) => {
                if (!r.ok) throw r;
                return r.json();
            })
            .then((restaurant) => {
                const allItems = [];
                (restaurant.categories || []).forEach((cat) => {
                    (cat.items || []).forEach((item) => {
                        allItems.push(item);
                    });
                });
                const cartItems = [];
                const skipped = [];
                (order.items || []).forEach((orderItem) => {
                    const match = allItems.find(
                        (mi) => mi.item_name === orderItem.item_name
                    );
                    if (match) {
                        cartItems.push({
                            id: match.id,
                            name: match.item_name,
                            type: match.item_type,
                            quantity: orderItem.quantity,
                            price: match.price * orderItem.quantity,
                            itemPrice: match.price,
                        });
                    } else {
                        skipped.push(orderItem.item_name);
                    }
                });
                if (skipped.length > 0) {
                    setSnackMessage(
                        "Skipped unavailable items: " + skipped.join(", ")
                    );
                }
                if (cartItems.length === 0) {
                    setSnackMessage("No items from this order are currently available.");
                    return;
                }
                const totalAmount = cartItems.reduce((sum, ci) => sum + ci.price, 0);
                navigate("/checkout/", {
                    state: {
                        orderItems: cartItems,
                        totalAmount: totalAmount,
                        restaurant: restaurant,
                    },
                });
            })
            .catch(() => {
                setSnackMessage("Unable to load restaurant menu for re-order.");
            });
    };

    return (
        <Box
            sx={{
                bgcolor: "background.default",
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
            }}
        >
            <Header showSearch={false} />
            <Box sx={{ flex: 1, maxWidth: 900, mx: "auto", width: "100%", px: { xs: 2, md: 4 }, py: 4 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>
                    My Orders
                </Typography>

                {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                        <CircularProgress />
                    </Box>
                ) : orders.length === 0 ? (
                    <Box sx={{ textAlign: "center", py: 8 }}>
                        <ReceiptLongIcon sx={{ fontSize: 64, color: "text.secondary", mb: 2 }} />
                        <Typography variant="h6" sx={{ color: "text.secondary" }}>
                            No orders yet
                        </Typography>
                        <Button
                            variant="contained"
                            sx={{ mt: 2 }}
                            onClick={() => navigate("/")}
                        >
                            Browse Restaurants
                        </Button>
                    </Box>
                ) : (
                    <>
                        {/* Order Detail View */}
                        {selectedOrder && (
                            <Card sx={{ mb: 3, p: 0 }}>
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                                        <Box>
                                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                                {selectedOrder.restaurant_name}
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                                {formatDate(selectedOrder.created_at)}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                                            <Chip
                                                label={formatStatus(selectedOrder.status)}
                                                color={STATUS_COLORS[selectedOrder.status] || "default"}
                                                size="small"
                                                sx={{ fontWeight: 600 }}
                                            />
                                            <Button
                                                size="small"
                                                onClick={() => setSelectedOrder(null)}
                                                sx={{ textTransform: "none" }}
                                            >
                                                Close
                                            </Button>
                                        </Box>
                                    </Box>

                                    <Divider sx={{ mb: 2 }} />

                                    {/* Item breakdown */}
                                    {(selectedOrder.items || []).map((item, idx) => (
                                        <Box
                                            key={idx}
                                            sx={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                py: 1,
                                                px: 1,
                                                bgcolor: idx % 2 === 0 ? "#fafafa" : "transparent",
                                                borderRadius: 1,
                                            }}
                                        >
                                            <Box sx={{ display: "flex", gap: 2 }}>
                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                    {item.item_name}
                                                </Typography>
                                                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                                    x{item.quantity}
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {"₹"}{item.price}
                                            </Typography>
                                        </Box>
                                    ))}

                                    <Divider sx={{ my: 2 }} />

                                    {selectedOrder.discount > 0 && (
                                        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                                            <Typography variant="body2" sx={{ color: "success.main" }}>
                                                Discount
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: "success.main", fontWeight: 500 }}>
                                                -{"₹"}{selectedOrder.discount}
                                            </Typography>
                                        </Box>
                                    )}

                                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                            Total
                                        </Typography>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                            {"₹"}{selectedOrder.total}
                                        </Typography>
                                    </Box>

                                    {selectedOrder.payment && (
                                        <Typography variant="body2" sx={{ color: "text.secondary", mt: 1 }}>
                                            Payment: {selectedOrder.payment}
                                        </Typography>
                                    )}

                                    {selectedOrder.address && (
                                        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
                                            Delivered to: {selectedOrder.address.flat_building_name}, {selectedOrder.address.locality}, {selectedOrder.address.city} - {selectedOrder.address.pincode}
                                        </Typography>
                                    )}

                                    <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                                        <Button
                                            variant="contained"
                                            size="small"
                                            startIcon={<ReplayIcon />}
                                            onClick={() => handleReorder(selectedOrder)}
                                            sx={{ textTransform: "none" }}
                                        >
                                            Re-order
                                        </Button>
                                    </Box>
                                </CardContent>
                            </Card>
                        )}

                        {detailLoading && (
                            <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                                <CircularProgress size={24} />
                            </Box>
                        )}

                        {/* Order List */}
                        {orders.map((order) => (
                            <Card
                                key={order.id}
                                sx={{
                                    mb: 2,
                                    border: selectedOrder && selectedOrder.id === order.id
                                        ? "2px solid"
                                        : "1px solid transparent",
                                    borderColor: selectedOrder && selectedOrder.id === order.id
                                        ? "primary.main"
                                        : "transparent",
                                }}
                            >
                                <CardActionArea
                                    onClick={() => fetchOrderDetail(order.id)}
                                    sx={{ p: 0 }}
                                >
                                    <CardContent sx={{ p: 2.5 }}>
                                        <Box
                                            sx={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "flex-start",
                                            }}
                                        >
                                            <Box sx={{ flex: 1 }}>
                                                <Typography
                                                    variant="subtitle1"
                                                    sx={{ fontWeight: 600 }}
                                                >
                                                    {order.restaurant_name}
                                                </Typography>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: "text.secondary",
                                                        mt: 0.5,
                                                    }}
                                                >
                                                    {(order.items || [])
                                                        .map(
                                                            (i) =>
                                                                i.item_name + " x" + i.quantity
                                                        )
                                                        .join(", ")}
                                                </Typography>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        color: "text.secondary",
                                                        display: "block",
                                                        mt: 0.5,
                                                    }}
                                                >
                                                    {formatDate(order.created_at)}
                                                </Typography>
                                            </Box>
                                            <Box
                                                sx={{
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: "flex-end",
                                                    gap: 1,
                                                }}
                                            >
                                                <Chip
                                                    label={formatStatus(order.status)}
                                                    color={
                                                        STATUS_COLORS[order.status] || "default"
                                                    }
                                                    size="small"
                                                    sx={{ fontWeight: 600 }}
                                                />
                                                <Typography
                                                    variant="subtitle2"
                                                    sx={{ fontWeight: 700 }}
                                                >
                                                    {"₹"}{order.total}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </CardContent>
                                </CardActionArea>
                            </Card>
                        ))}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <Box
                                sx={{
                                    display: "flex",
                                    justifyContent: "center",
                                    mt: 3,
                                }}
                            >
                                <Pagination
                                    count={totalPages}
                                    page={page}
                                    onChange={handlePageChange}
                                    color="primary"
                                />
                            </Box>
                        )}
                    </>
                )}
            </Box>

            <Snackbar
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                open={Boolean(snackMessage)}
                autoHideDuration={4000}
                onClose={() => setSnackMessage(null)}
                message={snackMessage}
                action={
                    <IconButton
                        size="small"
                        color="inherit"
                        onClick={() => setSnackMessage(null)}
                    >
                        <Close fontSize="small" />
                    </IconButton>
                }
            />
            <Footer />
        </Box>
    );
}
