import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import productModel from "../models/productModel.js";
import Stripe from 'stripe'



// global variables
const currency = 'lkr'
const deliveryCharge = 100


// gateway initialize
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

// Atomically validate and decrement stock for all ordered items; rolls back on any failure
const reserveStockAndBuildItems = async (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Order must contain at least one item");
    }

    const decremented = [];
    const verifiedItems = [];
    let itemsSubtotal = 0;

    try {
        for (const item of items) {
            const qty = Number(item.quantity);
            if (!Number.isInteger(qty) || qty <= 0) {
                throw new Error(`Invalid quantity for ${item.name || "product"}`);
            }

            const product = await productModel.findById(item._id);
            if (!product) {
                throw new Error(`Product "${item.name || item._id}" is no longer available`);
            }

            let unitPrice = product.price;
            let resolvedColor = item.color || "";
            let resolvedColorHex = item.colorHex || "";

            if (Array.isArray(product.variants) && product.variants.length > 0) {
                const matchedVariant = resolvedColor
                    ? product.variants.find((v) => v.color === resolvedColor && v.size === item.size)
                    : product.variants.find((v) => v.size === item.size);

                if (!matchedVariant) {
                    throw new Error(
                        `Selected option (${resolvedColor ? resolvedColor + " / " : ""}${item.size}) is unavailable for "${product.name}"`
                    );
                }

                const updatedProduct = await productModel.findOneAndUpdate(
                    {
                        _id: product._id,
                        variants: {
                            $elemMatch: {
                                color: matchedVariant.color,
                                size: matchedVariant.size,
                                stock: { $gte: qty }
                            }
                        }
                    },
                    { $inc: { "variants.$.stock": -qty } },
                    { new: true }
                );

                if (!updatedProduct) {
                    const label = matchedVariant.color
                        ? `${matchedVariant.color} - ${matchedVariant.size}`
                        : `Size ${matchedVariant.size}`;
                    throw new Error(
                        `Insufficient stock for "${product.name}" (${label}). Only ${matchedVariant.stock} left.`
                    );
                }

                decremented.push({
                    productId: product._id,
                    color: matchedVariant.color,
                    size: matchedVariant.size,
                    quantity: qty
                });

                unitPrice = matchedVariant.price;
                resolvedColor = matchedVariant.color;
                resolvedColorHex = matchedVariant.colorHex || "";
            }

            const matchedColorObj = resolvedColor
                ? (product.colors || []).find((c) => c.name === resolvedColor)
                : null;
            const resolvedImages =
                matchedColorObj && Array.isArray(matchedColorObj.images) && matchedColorObj.images.length > 0
                    ? matchedColorObj.images
                    : product.image;

            itemsSubtotal += unitPrice * qty;
            verifiedItems.push({
                ...item,
                name: product.name,
                image: resolvedImages,
                color: resolvedColor,
                colorHex: resolvedColorHex,
                size: item.size,
                price: unitPrice,
                quantity: qty
            });
        }

        return { verifiedItems, totalAmount: itemsSubtotal + deliveryCharge, decremented };
    } catch (error) {
        await restoreStock(decremented);
        throw error;
    }
};

// Restore previously reserved stock (e.g., on failed/cancelled payment or rollback)
const restoreStock = async (entries) => {
    if (!Array.isArray(entries)) return;
    for (const entry of entries) {
        const productId = entry.productId || entry._id;
        const qty = Number(entry.quantity);
        if (!productId || !entry.size || !qty || qty <= 0) continue;

        const elemMatch = entry.color
            ? { color: entry.color, size: entry.size }
            : { size: entry.size };

        await productModel.updateOne(
            { _id: productId, variants: { $elemMatch: elemMatch } },
            { $inc: { "variants.$.stock": qty } }
        );
    }
};


//  Placing order using COD method
const placeOrder = async (req, res) => {
    let decremented = [];
    try {
        const { userId, items, address } = req.body
        const reserved = await reserveStockAndBuildItems(items);
        decremented = reserved.decremented;

        const orderData = {
            userId,
            items: reserved.verifiedItems,
            amount: reserved.totalAmount,
            address,
            paymentMethod: 'COD',
            payment: false,
            date: Date.now()
        }
        const newOrder = new orderModel(orderData)
        await newOrder.save()
        await userModel.findByIdAndUpdate(userId, {cartData:{}})
        res.status(200).json({ success: true, message: 'Order Placed Successfully'})
    } catch (error) {
        console.log(error)
        if (decremented.length > 0) {
            await restoreStock(decremented);
        }
        res.json({ success: false, message: error.message || 'Failed To Place Order'})
    }
}



//  Placing order using Visamaster method
const placeOrderVisamaster = async (req, res) => {
    let decremented = [];
    let createdOrderId = null;
    try {
        const { userId, items, address } = req.body
        const origin = req.headers.origin || 'http://localhost:5173';
        const reserved = await reserveStockAndBuildItems(items);
        decremented = reserved.decremented;

        const orderData = {
            userId,
            items: reserved.verifiedItems,
            amount: reserved.totalAmount,
            address,
            paymentMethod: 'VisaMaster',
            payment: false,
            date: Date.now()
        }
        const newOrder = new orderModel(orderData)
        await newOrder.save()
        createdOrderId = newOrder._id;

        const line_items = reserved.verifiedItems.map((item) => ({
            price_data: {
                currency:currency,
                product_data: {
                    name: item.color ? `${item.name} (${item.color} - ${item.size})` : `${item.name} (${item.size})`
                },
                unit_amount: Math.round(item.price * 100)
            },
            quantity:item.quantity
        }))

        line_items.push({
            price_data: {
                currency:currency,
                product_data: {
                    name:'Delivery Charges'
                },
                unit_amount:deliveryCharge*100
            },
            quantity:1
        })

        const session = await stripe.checkout.sessions.create({
            success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
            line_items,
            mode: 'payment',
        })
        res.json({success: true, session_url: session.url});
    } catch (error) {
        console.log(error)
        if (createdOrderId) {
            await orderModel.findByIdAndDelete(createdOrderId);
        }
        if (decremented.length > 0) {
            await restoreStock(decremented);
        }
        res.json({success:false, message:error.message})
    }
}

// Verify Visamaster
const verifyVisamaster = async (req, res) => {
    const { orderId, success, userId } = req.body;
    try {
      const order = await orderModel.findById(orderId);
      if (!order) {
        return res.json({ success: false, message: "Order not found" });
      }
      if (success === "true") {
        await orderModel.findByIdAndUpdate(orderId, { payment: true });
        await userModel.findByIdAndUpdate(userId, { cartData: {} });
        res.json({success:true})
      } else {
        if (!order.payment) {
            await restoreStock(order.items);
        }
        await orderModel.findByIdAndDelete(orderId)
        res.json({success:false})
      }
    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message})
    }
};
  



// All orders data for Admin PAnel
const allOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({})
        res.json({success: true, orders})
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }

}


// User Order for Frontend
const userOrders = async (req, res) => {
    try {
        const {userId} = req.body
        const orders = await orderModel.find({userId})
        res.json({success:true,orders})

    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message})
    }
}


// Update Order Status from Admin Panel
const updateStatus = async (req, res) => {
    try {
        const {orderId, status} = req.body
        await orderModel.findByIdAndUpdate(orderId, {status})
        res.json({success:true, message:'Status Updated'})
    } catch (error) {
        console.log(error)
        res.json({success:false, message:error.message})
    }
}







export {
    placeOrder,
    placeOrderVisamaster,
    allOrders,
    userOrders,
    updateStatus,
    verifyVisamaster
}