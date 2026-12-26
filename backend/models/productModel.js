import mongoose from "mongoose";

const variantSchema = new mongoose.Schema({
  color: { type: String, default: "", trim: true },
  colorHex: { type: String, default: "" },
  size: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, default: 0, min: 0 }
}, { _id: true });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  image: { type: Array, required: true },
  category: { type: String, required: true },
  subCategory: { type: String, required: true },
  sizes: { type: Array, required: true },
  hasColors: { type: Boolean, default: false },
  colors: { type: Array, default: [] },
  variants: { type: [variantSchema], default: [] },
  bestseller: { type: Boolean },
  date: { type: Number, required: true }
})

const productModel = mongoose.models.product || mongoose.model("product", productSchema);

export default productModel

