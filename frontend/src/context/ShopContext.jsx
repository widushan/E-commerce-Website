import React, { createContext, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export const ShopContext = createContext();

export const makeVariantKey = (color, size) => {
    const cleanColor = (color || '').trim();
    return cleanColor ? `${cleanColor}::${size}` : size;
};

export const parseVariantKey = (key = '') => {
    const str = String(key);
    if (str.includes('::')) {
        const [color, ...rest] = str.split('::');
        return { color, size: rest.join('::') };
    }
    return { color: '', size: str };
};

export const isColorWiseProduct = (product) => {
    if (!product) return false;
    if (typeof product.hasColors === 'boolean') return product.hasColors;
    return Array.isArray(product.variants) && product.variants.some((v) => v.color && v.color.trim() !== '');
};

export const getColorImages = (product, colorName) => {
    if (!product) return [];
    if (colorName && Array.isArray(product.colors)) {
        const matched = product.colors.find((c) => c.name === colorName);
        if (matched && Array.isArray(matched.images) && matched.images.length > 0) {
            return matched.images;
        }
    }
    return Array.isArray(product.image) ? product.image : [];
};

export const getVariantInfo = (product, variantKey) => {
    if (!product || !Array.isArray(product.variants) || product.variants.length === 0) {
        return null;
    }
    const { color, size } = parseVariantKey(variantKey);
    if (color) {
        return product.variants.find((v) => v.color === color && v.size === size) || null;
    }
    return product.variants.find((v) => (!v.color || v.color === '') && v.size === size)
        || product.variants.find((v) => v.size === size)
        || null;
};

const ShopContextProvider = (props) => {

    const currency = "Rs.";
    const delivery_fee = 100;
    const backendUrl = import.meta.env.VITE_BACKEND_URL;
    const [search, setSearch] = useState('');
    const [showSearch, setShowSearch] = useState(false);
    const [cartItems, setCartItems] = useState({});
    const [products, setProducts] = useState([]);
    const [token, setToken] = useState(localStorage.getItem('token') || '');
    const [wishlist, setWishlist] = useState(() => {
        try {
            const saved = localStorage.getItem('wishlist');
            const parsed = saved ? JSON.parse(saved) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    });
    const [quickViewProduct, setQuickViewProduct] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        try {
            localStorage.setItem('wishlist', JSON.stringify(wishlist));
        } catch {
            // ignore storage errors
        }
    }, [wishlist]);

    const toggleWishlist = (productId) => {
        if (!productId) return;
        setWishlist((prev) => {
            const exists = prev.includes(productId);
            if (exists) {
                toast.info('Removed from wishlist');
                return prev.filter((id) => id !== productId);
            }
            toast.success('Added to wishlist');
            return [...prev, productId];
        });
    };

    const isInWishlist = (productId) => wishlist.includes(productId);
    const getWishlistCount = () => wishlist.filter((id) => products.some((p) => p._id === id)).length;

    const addToCart = async (itemId, size, color = '', quantity = 1) => {
        const product = products.find((p) => p._id === itemId);
        const hasVariants = Array.isArray(product?.variants) && product.variants.length > 0;
        const hasColors = isColorWiseProduct(product);
        const qtyToAdd = Math.max(1, Math.floor(Number(quantity) || 1));

        if (hasColors && !color) {
            toast.error('Please select a Color');
            return false;
        }

        if (!size) {
            toast.error('Please select a Size');
            return false;
        }

        const variantKey = hasColors ? makeVariantKey(color, size) : size;
        const currentQty = cartItems[itemId]?.[variantKey] || 0;
        const nextQty = currentQty + qtyToAdd;

        if (hasVariants) {
            const variant = getVariantInfo(product, variantKey);
            if (!variant) {
                toast.error('Selected option is not available');
                return false;
            }
            if (variant.stock <= 0) {
                toast.error('This size is currently out of stock');
                return false;
            }
            if (nextQty > variant.stock) {
                const label = variant.color ? `${variant.color} - ${variant.size}` : `Size ${variant.size}`;
                toast.error(`Only ${variant.stock} item(s) available in stock for ${label}`);
                return false;
            }
        }

        const cartData = structuredClone(cartItems);
        if (cartData[itemId]) {
            cartData[itemId][variantKey] = nextQty;
        } else {
            cartData[itemId] = {};
            cartData[itemId][variantKey] = qtyToAdd;
        }
        setCartItems(cartData);

        if (token) {
            try {
                const response = await axios.post(
                    backendUrl + '/api/cart/add',
                    { itemId, size: variantKey, quantity: qtyToAdd },
                    { headers: { token } }
                );
                if (response.data.success) {
                    toast.success('Product added to cart successfully!');
                    return true;
                } else {
                    toast.error(response.data.message || 'Failed to add product to cart');
                    setCartItems(cartItems);
                    return false;
                }
            } catch (error) {
                console.log(error);
                toast.error(error.response?.data?.message || 'Failed to add product to cart');
                setCartItems(cartItems);
                return false;
            }
        } else {
            toast.success('Product added to cart!');
            return true;
        }
    };

    const getCartCount = () => {
        let totalCount = 0;
        if (!cartItems || typeof cartItems !== 'object') return totalCount;

        for (const items in cartItems) {
            if (cartItems[items] && typeof cartItems[items] === 'object') {
                for (const item in cartItems[items]) {
                    try {
                        if (cartItems[items][item] > 0) {
                            totalCount += cartItems[items][item];
                        }
                    } catch (error) {
                        console.log('Error calculating cart count:', error);
                    }
                }
            }
        }
        return totalCount;
    };

    const updateQuantity = async (itemId, variantKey, quantity) => {
        const product = products.find((p) => p._id === itemId);

        if (quantity > 0 && Array.isArray(product?.variants) && product.variants.length > 0) {
            const variant = getVariantInfo(product, variantKey);
            if (variant && quantity > variant.stock) {
                const label = variant.color ? `${variant.color} - ${variant.size}` : `Size ${variant.size}`;
                toast.error(`Only ${variant.stock} item(s) available in stock for ${label}`);
                return;
            }
        }

        const cartData = structuredClone(cartItems);

        if (quantity <= 0) {
            if (cartData[itemId] && cartData[itemId][variantKey] !== undefined) {
                delete cartData[itemId][variantKey];
                if (Object.keys(cartData[itemId]).length === 0) {
                    delete cartData[itemId];
                }
            }
        } else {
            if (!cartData[itemId]) {
                cartData[itemId] = {};
            }
            cartData[itemId][variantKey] = quantity;
        }

        setCartItems(cartData);

        if (token) {
            try {
                const response = await axios.post(
                    backendUrl + '/api/cart/update',
                    { itemId, size: variantKey, quantity },
                    { headers: { token } }
                );
                if (response.data.success) {
                    if (quantity === 0) {
                        toast.success('Product removed from cart successfully!');
                    } else {
                        toast.success('Product quantity updated successfully!');
                    }
                } else {
                    toast.error(response.data.message || 'Failed to update product quantity');
                    setCartItems(cartItems);
                }
            } catch (error) {
                console.log(error);
                toast.error(error.response?.data?.message || 'Failed to update product quantity');
                setCartItems(cartItems);
            }
        }
    };

    const getCartAmount = () => {
        let totalAmount = 0;
        if (!cartItems || typeof cartItems !== 'object') return totalAmount;

        for (const items in cartItems) {
            const itemInfo = products.find((product) => product._id === items);
            if (!itemInfo) continue;

            if (cartItems[items] && typeof cartItems[items] === 'object') {
                for (const variantKey in cartItems[items]) {
                    try {
                        const qty = cartItems[items][variantKey];
                        if (qty > 0) {
                            const variant = getVariantInfo(itemInfo, variantKey);
                            const unitPrice = variant ? variant.price : itemInfo.price;
                            if (unitPrice) {
                                totalAmount += unitPrice * qty;
                            }
                        }
                    } catch (error) {
                        console.log('Error calculating cart amount:', error);
                    }
                }
            }
        }
        return totalAmount;
    };

    const getProductsData = async () => {
        try {
            const response = await axios.get(backendUrl + '/api/product/list');
            if (response.data.success) {
                setProducts(response.data.products);
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            console.log('Error fetching products:', error);
            toast.error(error.response?.data?.message || error.message || 'Failed to fetch products');
        }
    };

    const logout = () => {
        setToken('');
        localStorage.removeItem('token');
        toast.success('Logged out successfully!');
        navigate('/');
    };

    const getUserCart = async (activeToken) => {
        try {
            const response = await axios.post(backendUrl + '/api/cart/get', {}, { headers: { token: activeToken } });
            if (response.data.success) {
                setCartItems(response.data.cartData || {});
            } else {
                toast.error(response.data.message);
            }
        } catch (error) {
            console.log(error);
            toast.error(error.response?.data?.message || error.message);
        }
    };

    useEffect(() => {
        getProductsData();
    }, []);

    useEffect(() => {
        if (token) {
            getUserCart(token);
        } else if (localStorage.getItem('token')) {
            setToken(localStorage.getItem('token'));
        }
    }, [token]);

    const value = {
        products, currency, delivery_fee,
        search, setSearch,
        showSearch, setShowSearch,
        cartItems, setCartItems, addToCart,
        getCartCount, updateQuantity,
        getCartAmount,
        getProductsData,
        makeVariantKey, parseVariantKey, getVariantInfo, isColorWiseProduct, getColorImages,
        wishlist, toggleWishlist, isInWishlist, getWishlistCount,
        quickViewProduct, setQuickViewProduct,
        navigate,
        backendUrl,
        setToken, token, logout
    };

    return (
        <ShopContext.Provider value={value}>
            {props.children}
        </ShopContext.Provider>
    );
};

export default ShopContextProvider;
