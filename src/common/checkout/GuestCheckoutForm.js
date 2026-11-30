import React, { useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";

export default function GuestCheckoutForm({ states, onSubmit }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [flat, setFlat] = useState("");
    const [locality, setLocality] = useState("");
    const [city, setCity] = useState("");
    const [pincode, setPincode] = useState("");
    const [stateUuid, setStateUuid] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const hasContactInfo = email.trim() || phone.trim();
    const pincodeInvalid = pincode && (pincode.length !== 6 || isNaN(pincode));
    const showError = (field) => submitted && !field;

    const handleSubmit = () => {
        setSubmitted(true);
        if (!name.trim() || !hasContactInfo || !flat.trim() || !locality.trim() ||
            !city.trim() || !stateUuid || !pincode || pincodeInvalid) {
            return;
        }
        onSubmit({
            guest_name: name.trim(),
            guest_email: email.trim() || null,
            guest_phone: phone.trim() || null,
            address: {
                flat_buil_number: flat.trim(),
                locality: locality.trim(),
                city: city.trim(),
                pincode: pincode.trim(),
                state_uuid: stateUuid,
            },
        });
    };

    return (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 440, py: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Contact Information
            </Typography>
            <TextField label="Full Name" size="small" required fullWidth
                value={name} onChange={(e) => setName(e.target.value)}
                error={showError(name.trim())}
                helperText={showError(name.trim()) ? "required" : ""} />
            <TextField label="Email" size="small" fullWidth type="email"
                value={email} onChange={(e) => setEmail(e.target.value)}
                error={submitted && !hasContactInfo}
                helperText={submitted && !hasContactInfo ? "Email or phone required" : ""} />
            <TextField label="Phone" size="small" fullWidth
                value={phone} onChange={(e) => setPhone(e.target.value)}
                error={submitted && !hasContactInfo}
                helperText={submitted && !hasContactInfo ? "Email or phone required" : ""} />

            <Typography variant="subtitle2" sx={{ fontWeight: 600, mt: 1 }}>
                Delivery Address
            </Typography>
            <TextField label="Flat / Building No" size="small" required fullWidth
                value={flat} onChange={(e) => setFlat(e.target.value)}
                error={showError(flat.trim())}
                helperText={showError(flat.trim()) ? "required" : ""} />
            <TextField label="Locality" size="small" required fullWidth
                value={locality} onChange={(e) => setLocality(e.target.value)}
                error={showError(locality.trim())}
                helperText={showError(locality.trim()) ? "required" : ""} />
            <Box sx={{ display: "flex", gap: 2 }}>
                <TextField label="City" size="small" required fullWidth
                    value={city} onChange={(e) => setCity(e.target.value)}
                    error={showError(city.trim())}
                    helperText={showError(city.trim()) ? "required" : ""} />
                <TextField label="Pincode" size="small" required fullWidth
                    value={pincode} onChange={(e) => setPincode(e.target.value)}
                    error={showError(pincode) || (submitted && pincodeInvalid)}
                    helperText={
                        showError(pincode) ? "required" :
                        submitted && pincodeInvalid ? "Must be 6 digits" : ""
                    } />
            </Box>
            <TextField label="State" size="small" select required fullWidth
                value={stateUuid} onChange={(e) => setStateUuid(e.target.value)}
                error={showError(stateUuid)}
                helperText={showError(stateUuid) ? "required" : ""}
                SelectProps={{ MenuProps: { PaperProps: { style: { maxHeight: 200 } } } }}>
                {(states || []).map((s) => (
                    <MenuItem key={s.id} value={s.id}>{s.state_name}</MenuItem>
                ))}
            </TextField>

            <Button variant="contained" color="primary" fullWidth onClick={handleSubmit} sx={{ mt: 1 }}>
                Continue to Payment
            </Button>
        </Box>
    );
}
