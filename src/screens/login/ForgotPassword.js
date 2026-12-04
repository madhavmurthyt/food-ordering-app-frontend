import React, { useState } from "react";
import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import FastfoodIcon from "@mui/icons-material/Fastfood";
import Footer from "../../common/footer/Footer";
import Config from "../../common/utils/Config";
import brand from "../../theme/brand";
import * as EmailValidator from "email-validator";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = () => {
        setError("");
        if (!email.trim()) { setError("Email is required"); return; }
        if (!EmailValidator.validate(email)) { setError("Invalid email address"); return; }

        setLoading(true);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Forgot Password").uri;
        fetch(uri, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim() }),
        })
            .then(() => setSubmitted(true))
            .catch(() => setSubmitted(true))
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
                        {submitted ? (
                            <Box sx={{ textAlign: "center" }}>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Check your email</Typography>
                                <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
                                    If an account with that email exists, we've sent a password reset link. Please check your inbox.
                                </Typography>
                                <Button component={Link} to="/login" variant="outlined" fullWidth>
                                    Back to Login
                                </Button>
                            </Box>
                        ) : (
                            <>
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, textAlign: "center" }}>
                                    Forgot password?
                                </Typography>
                                <Typography variant="body2" sx={{ color: "text.secondary", mb: 2.5, textAlign: "center" }}>
                                    Enter your email and we'll send you a reset link.
                                </Typography>
                                {error && (
                                    <Typography variant="caption" color="error" sx={{ display: "block", mb: 1.5, textAlign: "center" }}>
                                        {error}
                                    </Typography>
                                )}
                                <TextField
                                    label="Email"
                                    variant="outlined"
                                    size="small"
                                    required
                                    fullWidth
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                                    sx={{ mb: 2 }}
                                />
                                <Button
                                    variant="contained"
                                    color="primary"
                                    fullWidth
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    sx={{ py: 1.2, mb: 2 }}
                                >
                                    {loading ? "Sending..." : "Send Reset Link"}
                                </Button>
                                <Typography variant="body2" sx={{ textAlign: "center" }}>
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
