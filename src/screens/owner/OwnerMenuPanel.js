import React, { useState, useEffect, useCallback, useRef } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import CircularProgress from "@mui/material/CircularProgress";
import LinearProgress from "@mui/material/LinearProgress";
import Snackbar from "@mui/material/Snackbar";
import Avatar from "@mui/material/Avatar";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import ImageIcon from "@mui/icons-material/Image";
import Config from "../../common/utils/Config";
import { getAccessToken } from "../../common/utils/AuthGuard";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ITEM_TYPES = ["VEG", "NON_VEG"];

function ImageUploadSection({ itemId, imageUrl, onImageChange }) {
    const fileInputRef = useRef(null);
    const [preview, setPreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState("");
    const [dragOver, setDragOver] = useState(false);

    const currentImage = imageUrl
        ? (imageUrl.startsWith("http") ? imageUrl : Config.endpointPrefix + imageUrl)
        : null;

    const validateFile = (file) => {
        if (!ALLOWED_TYPES.includes(file.type)) {
            return "Only JPEG, PNG, and WebP images are allowed.";
        }
        if (file.size > MAX_FILE_SIZE) {
            return "File size must be less than 5 MB.";
        }
        return null;
    };

    const handleFileSelect = (file) => {
        if (!file) return;
        const validationError = validateFile(file);
        if (validationError) {
            setError(validationError);
            return;
        }
        setError("");
        setPreview(URL.createObjectURL(file));
        uploadFile(file);
    };

    const uploadFile = (file) => {
        setUploading(true);
        setUploadProgress(0);
        const formData = new FormData();
        formData.append("file", file);
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Owner Menu Item Image").uri
                .replace("{itemId}", itemId);

        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
                setUploadProgress(Math.round((e.loaded / e.total) * 100));
            }
        });
        xhr.addEventListener("load", () => {
            setUploading(false);
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    setPreview(null);
                    if (onImageChange) onImageChange(data.image_url, data.thumbnail_url);
                } catch {
                    setError("Upload succeeded but response was invalid.");
                }
            } else {
                try {
                    const data = JSON.parse(xhr.responseText);
                    setError(data.message || "Upload failed.");
                } catch {
                    setError("Upload failed.");
                }
                setPreview(null);
            }
        });
        xhr.addEventListener("error", () => {
            setUploading(false);
            setError("Upload failed. Please try again.");
            setPreview(null);
        });
        xhr.open("POST", uri);
        xhr.setRequestHeader("authorization", "Bearer " + getAccessToken());
        xhr.setRequestHeader("Accept", "application/json");
        xhr.send(formData);
    };

    const handleDelete = () => {
        const uri = Config.endpointPrefix +
            Config.endpoints.find((e) => e.name === "Owner Menu Item Image").uri
                .replace("{itemId}", itemId);
        fetch(uri, {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
        })
            .then((r) => {
                if (!r.ok) return r.json().then((err) => { throw err; });
                return r.json();
            })
            .then(() => {
                setPreview(null);
                if (onImageChange) onImageChange(null, null);
            })
            .catch((err) => {
                setError(err.message || "Failed to delete image.");
            });
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        handleFileSelect(file);
    };

    const displayImage = preview || currentImage;

    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Item Image</Typography>
            {displayImage ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Box
                        component="img"
                        src={displayImage}
                        alt="Item"
                        sx={{ width: 100, height: 100, objectFit: "cover", borderRadius: 1, border: "1px solid", borderColor: "divider" }}
                    />
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                        {!uploading && currentImage && (
                            <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={handleDelete}>
                                Remove
                            </Button>
                        )}
                        {!uploading && (
                            <Button size="small" startIcon={<CloudUploadIcon />}
                                onClick={() => fileInputRef.current && fileInputRef.current.click()}>
                                Replace
                            </Button>
                        )}
                    </Box>
                </Box>
            ) : (
                <Box
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    sx={{
                        border: "2px dashed",
                        borderColor: dragOver ? "primary.main" : "divider",
                        borderRadius: 1,
                        p: 3,
                        textAlign: "center",
                        cursor: "pointer",
                        bgcolor: dragOver ? "action.hover" : "transparent",
                        transition: "all 0.2s",
                    }}
                >
                    <CloudUploadIcon sx={{ fontSize: 36, color: "text.secondary", mb: 1 }} />
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                        Drag and drop an image here, or click to browse
                    </Typography>
                    <Typography variant="caption" sx={{ color: "text.disabled" }}>
                        JPEG, PNG, or WebP up to 5 MB
                    </Typography>
                </Box>
            )}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: "none" }}
                onChange={(e) => { handleFileSelect(e.target.files[0]); e.target.value = ""; }}
            />
            {uploading && (
                <Box sx={{ mt: 1 }}>
                    <LinearProgress variant="determinate" value={uploadProgress} />
                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        Uploading... {uploadProgress}%
                    </Typography>
                </Box>
            )}
            {error && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
                    {error}
                </Typography>
            )}
        </Box>
    );
}

function ItemFormDialog({ open, onClose, onSave, editItem, onImageChange }) {
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [type, setType] = useState("VEG");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (editItem) {
            setName(editItem.item_name || "");
            setPrice(String(editItem.price || ""));
            setType(editItem.item_type || editItem.type || "VEG");
        } else {
            setName(""); setPrice(""); setType("VEG");
        }
        setError(""); setSubmitting(false);
    }, [editItem, open]);

    const handleSave = () => {
        if (!name.trim()) { setError("Item name is required."); return; }
        if (!price || Number(price) <= 0) { setError("Price must be greater than 0."); return; }
        setError(""); setSubmitting(true);
        onSave({ item_name: name.trim(), price: Number(price), type }, () => setSubmitting(false));
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ fontWeight: 600 }}>
                {editItem ? "Edit Item" : "Add Item"}
            </DialogTitle>
            <DialogContent>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                    {error && <Typography variant="caption" color="error">{error}</Typography>}
                    <TextField label="Item Name" size="small" required fullWidth
                        value={name} onChange={(e) => setName(e.target.value)} />
                    <TextField label="Price" size="small" required fullWidth type="number"
                        value={price} onChange={(e) => setPrice(e.target.value)} />
                    <TextField label="Type" size="small" select required fullWidth
                        value={type} onChange={(e) => setType(e.target.value)}>
                        {ITEM_TYPES.map((t) => (
                            <MenuItem key={t} value={t}>{t.replace("_", " ")}</MenuItem>
                        ))}
                    </TextField>
                    {editItem && editItem.id && (
                        <ImageUploadSection
                            itemId={editItem.id}
                            imageUrl={editItem.image_url}
                            onImageChange={onImageChange}
                        />
                    )}
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose}>Cancel</Button>
                <Button variant="contained" onClick={handleSave} disabled={submitting}>
                    {submitting ? "Saving..." : "Save"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

export default function OwnerMenuPanel({ restaurant, onBack }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [snack, setSnack] = useState({ open: false, message: "" });

    const baseUri = Config.endpointPrefix +
        Config.endpoints.find((e) => e.name === "Owner Restaurant Item").uri +
        "/" + restaurant.id;

    const fetchItems = useCallback(() => {
        setLoading(true);
        fetch(Config.endpointPrefix + "/api/item/restaurant/" + restaurant.id, {
            headers: { Accept: "application/json" },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then((data) => { setItems(data || []); setLoading(false); })
            .catch(() => { setItems([]); setLoading(false); });
    }, [restaurant.id]);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    const handleAddItem = (itemData, done) => {
        fetch(baseUri + "/item", {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
            body: JSON.stringify(itemData),
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then(() => {
                done(); setDialogOpen(false);
                setSnack({ open: true, message: "Item added!" });
                fetchItems();
            })
            .catch(() => { done(); setSnack({ open: true, message: "Failed to add item." }); });
    };

    const handleEditItem = (itemData, done) => {
        fetch(baseUri + "/item/" + editItem.id, {
            method: "PUT",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
            body: JSON.stringify(itemData),
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then(() => {
                done(); setDialogOpen(false); setEditItem(null);
                setSnack({ open: true, message: "Item updated!" });
                fetchItems();
            })
            .catch(() => { done(); setSnack({ open: true, message: "Failed to update item." }); });
    };

    const handleDeleteItem = (item) => {
        fetch(baseUri + "/item/" + item.id, {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                authorization: "Bearer " + getAccessToken(),
            },
        })
            .then((r) => { if (!r.ok) throw r; return r.json(); })
            .then(() => {
                setSnack({ open: true, message: "Item deleted." });
                fetchItems();
            })
            .catch(() => setSnack({ open: true, message: "Failed to delete item." }));
    };

    const openAdd = () => { setEditItem(null); setDialogOpen(true); };
    const openEdit = (item) => { setEditItem(item); setDialogOpen(true); };

    const handleImageChange = () => {
        fetchItems();
    };

    return (
        <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
                <IconButton onClick={onBack}><ArrowBackIcon /></IconButton>
                <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {restaurant.restaurant_name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                        Menu Items
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
                <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
                    Add Item
                </Button>
            </Box>

            {loading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Paper>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 600, width: 56 }}>Image</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Price</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }} align="center">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {items.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5}>
                                            <Typography sx={{ textAlign: "center", py: 4, color: "text.secondary" }}>
                                                No menu items yet. Add the first one!
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    items.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell sx={{ p: 1 }}>
                                                {item.thumbnail_url ? (
                                                    <Avatar
                                                        variant="rounded"
                                                        src={item.thumbnail_url.startsWith("http") ? item.thumbnail_url : Config.endpointPrefix + item.thumbnail_url}
                                                        alt={item.item_name}
                                                        sx={{ width: 40, height: 40 }}
                                                    />
                                                ) : (
                                                    <Avatar variant="rounded" sx={{ width: 40, height: 40, bgcolor: "#f5f5f5" }}>
                                                        <ImageIcon sx={{ color: "#ccc" }} />
                                                    </Avatar>
                                                )}
                                            </TableCell>
                                            <TableCell>{item.item_name}</TableCell>
                                            <TableCell>{"₹"}{item.price}</TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={item.item_type || item.type}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: (item.item_type || item.type) === "VEG" ? "#4CAF5014" : "#E2374414",
                                                        color: (item.item_type || item.type) === "VEG" ? "#4CAF50" : "#E23744",
                                                        fontWeight: 600,
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell align="center">
                                                <IconButton size="small" onClick={() => openEdit(item)} title="Edit">
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                                <IconButton size="small" onClick={() => handleDeleteItem(item)} title="Delete"
                                                    sx={{ color: "error.main" }}>
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
            )}

            <ItemFormDialog
                open={dialogOpen}
                onClose={() => { setDialogOpen(false); setEditItem(null); }}
                onSave={editItem ? handleEditItem : handleAddItem}
                editItem={editItem}
                onImageChange={handleImageChange}
            />

            <Snackbar open={snack.open} autoHideDuration={3000}
                onClose={() => setSnack({ open: false, message: "" })} message={snack.message} />
        </Box>
    );
}
