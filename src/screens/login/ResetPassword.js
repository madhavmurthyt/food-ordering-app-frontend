import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import FastfoodIcon from "@mui/icons-material/Fastfood";
import Footer from "../../common/footer/Footer";
import Config from "../../common/utils/Config";
import brand from "../../theme/brand";

const PASSWORD_REGEX = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/;

export default function ResetPassword() {
    const { token } = useParams();
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [errors, setErrors] = useState({});
    const [apiError, setApiError] = useState("");
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = () => {
        const errs = {};
        if (!password) errs.password = "Required";
        else if (password.length < 8) errs.password = "Must be at least 8 characters";
        else if (!PASSWORD_REGEX.test(password))
            errs.password = "Must contain uppercase, lowercase, number, and special character";
        if (!confirm) errs.confirm = "Required";
        else if (password !== confirm) errs.confirm = "Passwords do not match";
        setErrors(errs);
        setApiError("");
        if (Object.keys(errs).length > 0) return;

        setLoading(true);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Reset Password").uri;
        fetch(uri, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({ token, new_password: password }),
        })
            .then((r) => {
                if (r.ok) { setSuccess(true); return; }
                return r.json().then((data) => { throw data; });
            })
            .catch((err) => {
                const code = err.code || "";
                if (code === "RPW-004") {
                    setApiError("This reset link has expired or already been used.");
                } else if (err.message) {
                    setApiError(err.message);
                } else {
                    setApiError("Something went wrong. Please try again.");
                }
            })
            .finally(() => setLoading(false));
    };

    return (
        <Box sx={{ bgcolor: "background.default", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
            <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: 2, py: 4 }}>
                <Paper elevation={3} sx={{ width: "100%", maxWidth: 420, borderRadius: 3, overflow: "hidden" }}>
                    <Box sx={{ background: "linear-gradient(135deg, #E23744 0%, #FF6B6B 100%)", py: 3.5, px: 3, textAlign: "center" }}>
                        <FastfoodIcon sx={{ fontSize: 40, color: "#fff", mb: 0.5 }} />
                        <Typography variant="h5" sx={{ fontWeight: 700, color: "#fff" }}>{brand.appName}</Typography>
                    </Box>

                    <Box sx={{ p: 3 }}>
                        {success ? (
                            <Box sx={{ textAlign: "center" }}>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                    Password reset successfully
                                </Typography>
                                <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
                                    You can now log in with your new password.
                                </Typography>
                                <Button component={Link} to="/login" variant="contained" color="primary" fullWidth sx={{ py: 1.2 }}>
                                    Go to Login
                                </Button>
                            </Box>
                        ) : (
                            <>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2.5, textAlign: "center" }}>
                                    Set new password
                                </Typography>
                                {apiError && (
                                    <Box sx={{ mb: 2, textAlign: "center" }}>
                                        <Typography variant="caption" color="error" sx={{ display: "block", mb: 1.5 }}>
                                            {apiError}
                                        </Typography>
                                        {apiError.includes("expired") || apiError.includes("used") ? (
                                            <Button component={Link} to="/forgot-password" variant="outlined" size="small">
                                                Request new link
                                            </Button>
                                        ) : null}
                                    </Box>
                                )}
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                    <TextField
                                        label="New Password"
                                        variant="outlined"
                                        size="small"
                                        required
                                        fullWidth
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        error={!!errors.password}
                                        helperText={errors.password || ""}
                                    />
                                    <TextField
                                        label="Confirm Password"
                                        variant="outlined"
                                        size="small"
                                        required
                                        fullWidth
                                        type="password"
                                        value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                        error={!!errors.confirm}
                                        helperText={errors.confirm || ""}
                                        onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                                    />
                                    <Button
                                        variant="contained"
                                        color="primary"
                                        fullWidth
                                        onClick={handleSubmit}
                                        disabled={loading}
                                        sx={{ py: 1.2 }}
                                    >
                                        {loading ? "Resetting..." : "Reset Password"}
                                    </Button>
                                </Box>
                                <Typography variant="body2" sx={{ textAlign: "center", mt: 2 }}>
                                    <Link to="/login" style={{ color: "inherit" }}>Back to Login</Link>
                                </Typography>
                            </>
                        )}
                    </Box>
                </Paper>
            </Box>
            <Footer />
        </Box>
    );
}
