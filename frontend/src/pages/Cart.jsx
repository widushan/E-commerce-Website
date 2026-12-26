import React, { useContext, useEffect, useState } from 'react'
import { ShopContext } from '../context/ShopContext'
import Title from '../components/Title'
import { assets } from '../assets/assets'
import CartTotal from '../components/CartTotal'

const Cart = () => {

  const { products, currency, cartItems, updateQuantity, navigate, parseVariantKey, getVariantInfo, getColorImages } = useContext(ShopContext);

  const [cartData, setCartData] = useState([]);

  useEffect(() => {
    if (products.length > 0 && cartItems && typeof cartItems === 'object') {
      const tempData = [];
      for (const itemId in cartItems) {
        if (cartItems[itemId] && typeof cartItems[itemId] === 'object') {
          for (const variantKey in cartItems[itemId]) {
            if (cartItems[itemId][variantKey] > 0) {
              tempData.push({
                _id: itemId,
                variantKey,
                quantity: cartItems[itemId][variantKey]
              });
            }
          }
        }
      }
      setCartData(tempData);
    } else {
      setCartData([]);
    }
  }, [cartItems, products]);

  return (
    <div className='border-t pt-14'>
      <div className='text-2xl mb-3'>
        <Title text1={'YOUR'} text2={'CART'} />
      </div>

      <div>
        {cartData.map((item) => {
          const productData = products.find((product) => product._id === item._id);
          if (!productData) return null;

          const { color, size } = parseVariantKey(item.variantKey);
          const variant = getVariantInfo(productData, item.variantKey);
          const unitPrice = variant ? variant.price : productData.price;
          const maxStock = variant ? variant.stock : undefined;
          const itemThumbnail = getColorImages(productData, color)?.[0] || productData.image?.[0];

          return (
            <div
              key={`${item._id}-${item.variantKey}`}
              className='py-4 border-t border-b text-gray-700 grid grid-cols-[4fr_0.8fr_0.5fr] sm:grid-cols-[4fr_2fr_0.5fr] items-center gap-4'
            >
              <div className='flex items-start gap-6'>
                <img src={itemThumbnail} className='w-16 sm:w-20' alt="" />

                <div>
                  <p className='text-xs sm:text-lg font-medium'>{productData.name}</p>

                  <div className='flex flex-wrap items-center gap-3 mt-2'>
                    <p>{currency} {unitPrice}</p>
                    {color && (
                      <span className='inline-flex items-center gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 border bg-slate-50 text-xs sm:text-sm'>
                        {variant?.colorHex && (
                          <span
                            className='w-3 h-3 rounded-full border border-gray-300 inline-block'
                            style={{ backgroundColor: variant.colorHex }}
                          />
                        )}
                        {color}
                      </span>
                    )}
                    <p className='px-2 sm:px-3 py-0.5 sm:py-1 border bg-slate-50 text-xs sm:text-sm'>{size}</p>
                    {maxStock !== undefined && (
                      <span className={`text-xs ${maxStock === 0 ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                        {maxStock === 0 ? 'Out of stock' : `(Stock: ${maxStock})`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <input
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!e.target.value || val <= 0) return;
                  updateQuantity(item._id, item.variantKey, val);
                }}
                type="number"
                min={1}
                max={maxStock}
                value={item.quantity}
                className='border max-w-14 sm:max-w-20 px-2 py-1'
              />

              <img
                onClick={() => updateQuantity(item._id, item.variantKey, 0)}
                src={assets.bin_icon}
                className='w-4 mr-4 sm:w-5 cursor-pointer'
                alt=""
              />
            </div>
          );
        })}
      </div>

      <div className='flex justify-end my-20'>
        <div className='w-full sm:w-[450px]'>
          <CartTotal />
          <div className='w-full text-end'>
            <button
              onClick={() => cartData.length > 0 && navigate('/placeorder')}
              disabled={cartData.length === 0}
              className='bg-black text-white my-8 px-8 py-3 text-sm active:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
            >
              CHECKOUT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart
