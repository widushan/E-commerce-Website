import userModel from '../models/userModel.js';
import productModel from '../models/productModel.js';

const parseVariantKey = (key = '') => {
    const str = String(key);
    if (str.includes('::')) {
        const [color, ...rest] = str.split('::');
        return { color, size: rest.join('::') };
    }
    return { color: '', size: str };
};

const findProductVariant = (product, variantKey) => {
    if (!product || !Array.isArray(product.variants) || product.variants.length === 0) {
        return null;
    }
    const { color, size } = parseVariantKey(variantKey);
    if (color) {
        return product.variants.find((v) => v.color === color && v.size === size) || null;
    }
    return product.variants.find((v) => v.size === size) || null;
};

//  add product to user cart
const addToCart = async (req,res) => {
    try {

        const { userId, itemId, size, quantity = 1 } = req.body
        const qtyToAdd = Number(quantity);
        if (!Number.isInteger(qtyToAdd) || qtyToAdd <= 0) {
            return res.json({ success: false, message: "Invalid quantity" });
        }

        const userData = await userModel.findById(userId)
        if (!userData) {
            return res.json({ success: false, message: "User not found" })
        }

        const product = await productModel.findById(itemId);
        if (!product) {
            return res.json({ success: false, message: "Product not found" });
        }

        let cartData = userData.cartData || {};
        const currentQty = cartData[itemId]?.[size] || 0;
        const nextQty = currentQty + qtyToAdd;

        if (Array.isArray(product.variants) && product.variants.length > 0) {
            const variant = findProductVariant(product, size);
            if (!variant) {
                return res.json({ success: false, message: "Selected color/size is not available" });
            }
            if (variant.stock <= 0) {
                return res.json({ success: false, message: "Selected variant is out of stock" });
            }
            if (nextQty > variant.stock) {
                const label = variant.color ? `${variant.color} - ${variant.size}` : `Size ${variant.size}`;
                return res.json({
                    success: false,
                    message: `Only ${variant.stock} item(s) available in stock for ${label}`
                });
            }
        }

        if (cartData[itemId]) {
            cartData[itemId][size] = nextQty;
        }
        else {
            cartData[itemId] = {};
            cartData[itemId][size] = qtyToAdd;
        }

        await userModel.findByIdAndUpdate(userId, {cartData})

        res.json({
            success: true,
            message: "Product Added To Cart Successfully"})

    } catch (error){
        console.log(error)
        res.json({
            success: false,
            message: "Error Adding Product To Cart",
            error: error.message})
    }
    
}



//  update user cart
const updateCart = async (req,res) => {
    try {
        const { userId, itemId, size, quantity } = req.body
        const userData = await userModel.findById(userId)
        if (!userData) {
            return res.json({ success: false, message: "User not found" })
        }
        let cartData = userData.cartData || {};

        if (quantity <= 0) {
            if (cartData[itemId]) {
                delete cartData[itemId][size];
                if (Object.keys(cartData[itemId]).length === 0) {
                    delete cartData[itemId];
                }
            }
        } else {
            const product = await productModel.findById(itemId);
            if (product && Array.isArray(product.variants) && product.variants.length > 0) {
                const variant = findProductVariant(product, size);
                if (!variant) {
                    return res.json({ success: false, message: "Selected color/size is not available" });
                }
                if (quantity > variant.stock) {
                    const label = variant.color ? `${variant.color} - ${variant.size}` : `Size ${variant.size}`;
                    return res.json({
                        success: false,
                        message: `Only ${variant.stock} item(s) available in stock for ${label}`
                    });
                }
            }

            if (!cartData[itemId]) {
                cartData[itemId] = {};
            }
            cartData[itemId][size] = quantity;
        }

        await userModel.findByIdAndUpdate(userId, {cartData})

        res.json({
            success: true,
            message: "Cart Updated Successfully"})
        
    } catch (error) {
        console.log(error)
        res.json({
            success: false,
            message: "Error Updating Cart",
            error: error.message})
        }
}



//  get user cart data
const getUserCart = async (req,res) => {
    try {
        const {userId} = req.body
        const userData = await userModel.findById(userId)
        if (!userData) {
            return res.json({ success: false, message: "User not found" })
        }
        let cartData = userData.cartData || {};
        res.json({
            success: true, cartData
        })
    } catch (error) {
        console.log(error)
        res.json({
            success: false,
            message: error.message
        })
    }
}


export { addToCart, updateCart, getUserCart }