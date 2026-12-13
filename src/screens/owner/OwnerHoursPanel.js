import React, { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import Chip from "@mui/material/Chip";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Config from "../../common/utils/Config";
import { getAccessToken } from "../../common/utils/AuthGuard";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_HOURS = DAY_NAMES.map((_, i) => ({
    day_of_week: i,
    open_time: "09:00",
    close_time: "22:00",
    is_closed: false,
}));

export default function OwnerHoursPanel({ restaurant, onBack }) {
    const [hours, setHours] = useState(DEFAULT_HOURS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [snack, setSnack] = useState({ open: false, message: "" });
    const [currentlyOpen, setCurrentlyOpen] = useState(null);

    const fetchHours = useCallback(() => {
        setLoading(true);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Get Restaurant Hours").uri
                .replace("{restaurantUuid}", restaurant.id);
        fetch(uri, { headers: { Accept: "application/json" } })
            .then((r) => {
                if (!r.ok) throw r;
                return r.json();
            })
            .then((data) => {
                if (data.hours && data.hours.length === 7) {
                    const sorted = [...data.hours].sort((a, b) => a.day_of_week - b.day_of_week);
                    setHours(sorted);
                }
                setCurrentlyOpen(data.currently_open);
                setLoading(false);
            })
            .catch(() => {
                setHours(DEFAULT_HOURS);
                setCurrentlyOpen(null);
                setLoading(false);
            });
    }, [restaurant.id]);

    useEffect(() => { fetchHours(); }, [fetchHours]);

    const handleTimeChange = (dayIndex, field, value) => {
        setHours((prev) => prev.map((h) =>
            h.day_of_week === dayIndex ? { ...h, [field]: value } : h
        ));
    };

    const handleClosedToggle = (dayIndex) => {
        setHours((prev) => prev.map((h) =>
            h.day_of_week === dayIndex ? { ...h, is_closed: !h.is_closed } : h
        ));
    };

    const handleSave = () => {
        setSaving(true);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Owner Restaurant Hours").uri
                .replace("{restaurantUuid}", restaurant.id);
        const payload = {
            hours: hours.map((h) => ({
                day_of_week: h.day_of_week,
                open_time: h.open_time,
                close_time: h.close_time,
                is_closed: h.is_closed,
            })),
        };
        fetch(uri, {
            method: "PUT",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
            body: JSON.stringify(payload),
        })
            .then((r) => {
                if (!r.ok) throw r;
                return r.json();
            })
            .then(() => {
                setSaving(false);
                setSnack({ open: true, message: "Hours saved successfully!" });
                fetchHours();
            })
            .catch((err) => {
                setSaving(false);
                if (err.json) {
                    err.json().then((data) => {
                        setSnack({ open: true, message: data.message || "Failed to save hours." });
                    }).catch(() => {
                        setSnack({ open: true, message: "Failed to save hours." });
                    });
                } else {
                    setSnack({ open: true, message: "Failed to save hours." });
                }
            });
    };

    return (
        <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                <IconButton onClick={onBack}><ArrowBackIcon /></IconButton>
                <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {restaurant.restaurant_name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        Operating Hours
                    </Typography>
                </Box>
                {currentlyOpen !== null && (
                    <Chip
                        label={currentlyOpen ? "Currently Open" : "Currently Closed"}
                        size="small"
                        sx={{
                            bgcolor: currentlyOpen ? "#4CAF5014" : "#E2374414",
                            color: currentlyOpen ? "#4CAF50" : "#E23744",
                            fontWeight: 600,
                        }}
                    />
                )}
            </Box>

            {loading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {/* Header row */}
                        <Box sx={{
                            display: "grid",
                            gridTemplateColumns: "120px 1fr 1fr 80px",
                            gap: 2,
                            alignItems: "center",
                            pb: 1,
                            borderBottom: "1px solid",
                            borderColor: "divider",
                        }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Day</Typography>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Open Time</Typography>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Close Time</Typography>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, textAlign: "center" }}>Closed</Typography>
                        </Box>

                        {hours.map((h) => (
                            <Box
                                key={h.day_of_week}
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: "120px 1fr 1fr 80px",
                                    gap: 2,
                                    alignItems: "center",
                                    opacity: h.is_closed ? 0.5 : 1,
                                    transition: "opacity 0.2s",
                                }}
                            >
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {DAY_NAMES[h.day_of_week]}
                                </Typography>
                                <TextField
                                    type="time"
                                    size="small"
                                    value={h.open_time || "09:00"}
                                    onChange={(e) => handleTimeChange(h.day_of_week, "open_time", e.target.value)}
                                    disabled={h.is_closed}
                                    inputProps={{ step: 300 }}
                                />
                                <TextField
                                    type="time"
                                    size="small"
                                    value={h.close_time || "22:00"}
                                    onChange={(e) => handleTimeChange(h.day_of_week, "close_time", e.target.value)}
                                    disabled={h.is_closed}
                                    inputProps={{ step: 300 }}
                                />
                                <Box sx={{ display: "flex", justifyContent: "center" }}>
                                    <Switch
                                        checked={h.is_closed}
                                        onChange={() => handleClosedToggle(h.day_of_week)}
                                        size="small"
                                    />
                                </Box>
                            </Box>
                        ))}

                        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                            <Button variant="contained" onClick={handleSave} disabled={saving}>
                                {saving ? "Saving..." : "Save Hours"}
                            </Button>
                        </Box>
                    </Box>
                </Paper>
            )}

            <Snackbar
                open={snack.open}
                autoHideDuration={3000}
                onClose={() => setSnack({ open: false, message: "" })}
                message={snack.message}
            />
        </Box>
    );
}
