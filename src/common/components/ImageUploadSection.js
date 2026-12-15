import React, { useState, useRef } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import DeleteIcon from "@mui/icons-material/Delete";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import Config from "../utils/Config";
import { getAccessToken } from "../utils/AuthGuard";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function ImageUploadSection({ itemId, imageUrl, onImageChange }) {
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
