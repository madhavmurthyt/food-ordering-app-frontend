import React from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";

export default function CategoryBar({ categories, activeCategories, onCategoryClick, onClearFilters }) {
    const selectedIds = activeCategories || [];
    const hasSelection = selectedIds.length > 0;

    return (
        <Box
            sx={{
                display: "flex",
                gap: 1.5,
                overflowX: "auto",
                py: 2,
                px: { xs: 2, md: 4 },
                "&::-webkit-scrollbar": { display: "none" },
                scrollbarWidth: "none",
                alignItems: "center",
            }}
        >
            <Chip
                label="All"
                onClick={onClearFilters}
                variant={!hasSelection ? "filled" : "outlined"}
                color={!hasSelection ? "primary" : "default"}
                sx={{
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    px: 1,
                    cursor: "pointer",
                    flexShrink: 0,
                }}
            />
            {categories.map((cat) => {
                const isSelected = selectedIds.includes(cat.id);
                return (
                    <Chip
                        key={cat.id}
                        label={cat.category_name || cat.name}
                        onClick={() => onCategoryClick(cat)}
                        variant={isSelected ? "filled" : "outlined"}
                        color={isSelected ? "primary" : "default"}
                        sx={{
                            fontWeight: 500,
                            fontSize: "0.85rem",
                            px: 1,
                            cursor: "pointer",
                            flexShrink: 0,
                        }}
                    />
                );
            })}
            {hasSelection && (
                <Chip
                    label="Clear"
                    onClick={onClearFilters}
                    variant="outlined"
                    size="small"
                    onDelete={onClearFilters}
                    sx={{
                        fontWeight: 500,
                        fontSize: "0.8rem",
                        flexShrink: 0,
                    }}
                />
            )}
        </Box>
    );
}
