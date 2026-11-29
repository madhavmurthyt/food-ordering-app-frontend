import React, { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Paper from "@mui/material/Paper";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import RefreshIcon from "@mui/icons-material/Refresh";
import Config from "../../common/utils/Config";
import { getAccessToken } from "../../common/utils/AuthGuard";

const statusColors = {
    PLACED: { bgcolor: "#2196F314", color: "#2196F3" },
    PREPARING: { bgcolor: "#FF980014", color: "#FF9800" },
    OUT_FOR_DELIVERY: { bgcolor: "#9C27B014", color: "#9C27B0" },
    DELIVERED: { bgcolor: "#4CAF5014", color: "#4CAF50" },
    CANCELLED: { bgcolor: "#E2374414", color: "#E23744" },
};

export default function OwnerOrdersPanel({ restaurant, onBack }) {
    const [orders, setOrders] = useState([]);
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchOrders = useCallback(() => {
        setLoading(true);
        setError("");
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Owner Restaurant Orders").uri
                .replace("{uuid}", restaurant.id);
        fetch(uri, {
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => {
                setOrders(data.orders || []);
                setCount(data.count || 0);
                setLoading(false);
            })
            .catch(() => {
                setError("Failed to load orders.");
                setOrders([]);
                setLoading(false);
            });
    }, [restaurant.id]);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    return (
        <Box sx={{ maxWidth: 900, mx: "auto", width: "100%" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                <IconButton onClick={onBack}><ArrowBackIcon /></IconButton>
                <Typography variant="h6" sx={{ fontWeight: 600, flex: 1 }}>
                    Orders — {restaurant.restaurant_name}
                </Typography>
                <IconButton onClick={fetchOrders} disabled={loading}>
                    <RefreshIcon />
                </IconButton>
            </Box>

            {loading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : error ? (
                <Paper sx={{ p: 4, textAlign: "center" }}>
                    <Typography color="error">{error}</Typography>
                </Paper>
            ) : orders.length === 0 ? (
                <Paper sx={{ p: 6, textAlign: "center" }}>
                    <Typography variant="h6" sx={{ color: "text.secondary" }}>
                        No incoming orders yet.
                    </Typography>
                </Paper>
            ) : (
                <>
                    <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
                        {count} order{count !== 1 ? "s" : ""}
                    </Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {orders.map((order) => (
                            <Paper key={order.id} sx={{ p: 2.5 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}>
                                    <Box>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                            {order.customer_name}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                            {new Date(order.date).toLocaleString()}
                                        </Typography>
                                    </Box>
                                    <Chip
                                        label={order.status}
                                        size="small"
                                        sx={{ ...(statusColors[order.status] || { bgcolor: "#9E9E9E14", color: "#9E9E9E" }), fontWeight: 600 }}
                                    />
                                </Box>

                                <Divider sx={{ mb: 1.5 }} />

                                {order.items && order.items.map((item, idx) => (
                                    <Box key={idx} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
                                        <Typography variant="body2">
                                            {item.item_name} x{item.quantity}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                            {"₹"}{item.price * item.quantity}
                                        </Typography>
                                    </Box>
                                ))}

                                <Divider sx={{ my: 1.5 }} />

                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                        {order.address}
                                    </Typography>
                                    <Box sx={{ textAlign: "right" }}>
                                        {order.discount > 0 && (
                                            <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>
                                                Discount: -{"₹"}{order.discount}
                                            </Typography>
                                        )}
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                            {"₹"}{order.bill}
                                        </Typography>
                                    </Box>
                                </Box>
                            </Paper>
                        ))}
                    </Box>
                </>
            )}
        </Box>
    );
}
