import { v2 as cloudinary } from "cloudinary";
import productModel from "../models/productModel.js";


// func for Add Product
const addProduct = async (req,res) => {
    try {
        const { name, description, price, category, subCategory, sizes, bestseller } = req.body;
        const image1 = req.files?.image1?.[0];
        const image2 = req.files?.image2?.[0];
        const image3 = req.files?.image3?.[0];
        const image4 = req.files?.image4?.[0];

        const images = [image1, image2, image3, image4].filter((item) => item !== undefined);

        if (images.length === 0) {
            return res.json({ success: false, message: "Please upload at least one product image" });
        }

        let parsedSizes = [];
        try {
            parsedSizes = sizes ? JSON.parse(sizes) : [];
        } catch {
            return res.json({ success: false, message: "Invalid product sizes format" });
        }

        if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
            return res.json({ success: false, message: "Please select at least one product size" });
        }

        const numericPrice = Number(price);
        if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
            return res.json({ success: false, message: "Please enter a valid product price" });
        }

        let imagesUrl = await Promise.all(
            images.map(async (item) => {
                let result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url;
            })
        );

        const productData = {
            name,
            description,
            price: numericPrice,
            category,
            subCategory,
            bestseller: bestseller === "true",
            sizes: parsedSizes,
            image: imagesUrl,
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



export {addProduct,listProducts,removeProduct,singleProduct}