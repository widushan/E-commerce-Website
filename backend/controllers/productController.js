import { v2 as cloudinary } from "cloudinary";
import productModel from "../models/productModel.js";


// Helper to validate and normalize variants array (supports both color-wise and size-only products)
const normalizeVariants = (rawVariants, hasColors = false) => {
    if (!Array.isArray(rawVariants) || rawVariants.length === 0) {
        return { error: hasColors ? "Please add at least one color and size variant" : "Please add at least one size with price and quantity" };
    }

    const normalized = [];
    const seen = new Set();

    for (const v of rawVariants) {
        const color = hasColors ? String(v.color || "").trim() : "";
        const colorHex = hasColors ? String(v.colorHex || "#000000").trim() : "";
        const size = String(v.size || "").trim();
        const price = Number(v.price);
        const stock = Number(v.stock);

        if (hasColors && !color) return { error: "Each color section must have a color name" };
        if (!size) return { error: "Each variant must have a size" };
        const label = color ? `${color} - ${size}` : `Size ${size}`;

        if (Number.isNaN(price) || price <= 0) {
            return { error: `Invalid price for ${label}` };
        }
        if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
            return { error: `Invalid quantity for ${label} (must be 0 or a whole number)` };
        }

        const key = `${color.toLowerCase()}::${size.toLowerCase()}`;
        if (seen.has(key)) {
            return { error: `Duplicate variant found for ${label}` };
        }
        seen.add(key);

        normalized.push({ color, colorHex, size, price, stock });
    }

    const uniqueSizes = [...new Set(normalized.map((v) => v.size))];
    const colorMap = new Map();
    if (hasColors) {
        for (const v of normalized) {
            if (!colorMap.has(v.color)) {
                colorMap.set(v.color, { name: v.color, hex: v.colorHex, images: [] });
            }
        }
    }
    const uniqueColors = Array.from(colorMap.values());
    const minPrice = Math.min(...normalized.map((v) => v.price));

    return { normalized, uniqueSizes, uniqueColors, minPrice };
};

// func for Add Product
const addProduct = async (req,res) => {
    try {
        const { name, description, price, category, subCategory, sizes, variants, hasColors, colorGroupsMeta, bestseller } = req.body;
        const isColorWise = hasColors === "true" || hasColors === true;

        // req.files can be an array (upload.any()) or object (upload.fields())
        const filesList = Array.isArray(req.files)
            ? req.files
            : Object.values(req.files || {}).flat();

        let productVariants = [];
        let productSizes = [];
        let productColors = [];
        let productImages = [];
        let basePrice = Number(price);

        if (variants) {
            let parsedVariants = [];
            try {
                parsedVariants = typeof variants === "string" ? JSON.parse(variants) : variants;
            } catch {
                return res.json({ success: false, message: "Invalid variants format" });
            }

            const result = normalizeVariants(parsedVariants, isColorWise);
            if (result.error) {
                return res.json({ success: false, message: result.error });
            }

            productVariants = result.normalized;
            productSizes = result.uniqueSizes;
            productColors = result.uniqueColors;
            basePrice = result.minPrice;
        } else {
            let parsedSizes = [];
            try {
                parsedSizes = sizes ? JSON.parse(sizes) : [];
            } catch {
                return res.json({ success: false, message: "Invalid product sizes format" });
            }

            if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
                return res.json({ success: false, message: "Please select at least one product size" });
            }

            if (!price || Number.isNaN(basePrice) || basePrice <= 0) {
                return res.json({ success: false, message: "Please enter a valid product price" });
            }

            productSizes = parsedSizes;
        }

        if (isColorWise) {
            let parsedMeta = [];
            if (colorGroupsMeta) {
                try {
                    parsedMeta = typeof colorGroupsMeta === "string" ? JSON.parse(colorGroupsMeta) : colorGroupsMeta;
                } catch {
                    return res.json({ success: false, message: "Invalid color groups metadata" });
                }
            }

            const groupsToProcess = parsedMeta.length > 0
                ? parsedMeta.map((m, idx) => ({
                    idx,
                    name: String(m.color || "").trim(),
                    hex: String(m.colorHex || "#000000").trim(),
                }))
                : productColors.map((c, idx) => ({ idx, name: c.name, hex: c.hex }));

            const uploadedColors = [];
            for (const grp of groupsToProcess) {
                const matchingFiles = filesList.filter((f) => f.fieldname === `colorImages_${grp.idx}`);
                if (matchingFiles.length === 0) {
                    return res.json({
                        success: false,
                        message: `Please upload at least one image for color "${grp.name || `#${grp.idx + 1}`}"`
                    });
                }

                const urls = await Promise.all(
                    matchingFiles.map(async (item) => {
                        const result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                        return result.secure_url;
                    })
                );

                uploadedColors.push({
                    name: grp.name,
                    hex: grp.hex,
                    images: urls,
                });
            }

            productColors = uploadedColors;
            productImages = uploadedColors.flatMap((c) => c.images);
        } else {
            const generalFiles = filesList.filter((f) => /^image[1-4]$/.test(f.fieldname));
            if (generalFiles.length === 0) {
                return res.json({ success: false, message: "Please upload at least one product image" });
            }

            productImages = await Promise.all(
                generalFiles.map(async (item) => {
                    const result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                    return result.secure_url;
                })
            );
            productColors = [];
        }

        const productData = {
            name,
            description,
            price: basePrice,
            category,
            subCategory,
            bestseller: bestseller === "true",
            sizes: productSizes,
            hasColors: isColorWise,
            colors: productColors,
            variants: productVariants,
            image: productImages,
            date: Date.now()
        };

        const product = new productModel(productData);
        await product.save();

        res.json({ success: true, message: "Product Added" });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
}

// func for Update Product Variants (stock, prices, colors, sizes)
const updateProductVariants = async (req, res) => {
    try {
        const { id, variants } = req.body;
        if (!id) {
            return res.json({ success: false, message: "Product ID is required" });
        }

        const existing = await productModel.findById(id);
        if (!existing) {
            return res.json({ success: false, message: "Product not found" });
        }

        const hasColors = typeof req.body.hasColors === "boolean"
            ? req.body.hasColors
            : Boolean(existing.hasColors) || (Array.isArray(variants) && variants.some((v) => String(v.color || "").trim() !== ""));

        const result = normalizeVariants(variants, hasColors);
        if (result.error) {
            return res.json({ success: false, message: result.error });
        }

        // Preserve existing per-color images if color names match
        const existingColorImageMap = new Map(
            (existing.colors || []).map((c) => [c.name, c.images || []])
        );
        const mergedColors = hasColors
            ? result.uniqueColors.map((c) => ({
                ...c,
                images: existingColorImageMap.get(c.name) || []
            }))
            : [];

        const updated = await productModel.findByIdAndUpdate(
            id,
            {
                hasColors,
                variants: result.normalized,
                sizes: result.uniqueSizes,
                colors: mergedColors,
                price: result.minPrice,
            },
            { new: true }
        );

        res.json({ success: true, message: "Product inventory updated", product: updated });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
}


// func for List Product
const listProducts = async (req,res) => {
    try {
        const products = await productModel.find({});
        res.json({success:true,products})
    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message })
    }
}


// func for Remove Product
const removeProduct = async (req,res) => {
    try {
        const {id} = req.body;
        await productModel.findByIdAndDelete(id);
        res.json({success:true, message: "Product Removed"})
    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message })
    }
}


// func for Single Product Info
const singleProduct = async (req,res) => {
    try {
        const {productId} = req.body;
        const product = await productModel.findById(productId);
        res.json({success:true,product})
    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message })
    }

}



export { addProduct, listProducts, removeProduct, singleProduct, updateProductVariants }