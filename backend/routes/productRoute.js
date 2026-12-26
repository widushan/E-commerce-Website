import express from 'express'
import { addProduct, listProducts, removeProduct, singleProduct, updateProduct, updateProductVariants } from '../controllers/productController.js'
import upload from '../middleware/multer.js'
import adminAuth from '../middleware/adminAuth.js';


const productRouter = express.Router();

productRouter.post('/add',adminAuth,upload.any(),addProduct);
productRouter.post('/update',adminAuth,upload.any(),updateProduct);
productRouter.get('/list',listProducts);
productRouter.post('/remove',adminAuth,removeProduct);
productRouter.post('/single',singleProduct);
productRouter.post('/update-variants',adminAuth,updateProductVariants);

export default productRouter