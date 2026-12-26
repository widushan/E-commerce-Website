import React, { useContext, useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import { ShopContext } from '../context/ShopContext'
import RelatedProducts from '../components/RelatedProducts'

const Product = () => {

  const { productId } = useParams();
  const location = useLocation();
  const initialColorFromCard = location.state?.selectedColor || '';
  const { products, currency, addToCart, isColorWiseProduct, getColorImages } = useContext(ShopContext);
  const [productData, setProductData] = useState(null);
  const [image, setImage] = useState('');
  const [selectedColor, setSelectedColor] = useState(initialColorFromCard);
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const found = products.find((item) => item._id === productId);
    if (found) {
      setProductData(found);
      const colorMode = isColorWiseProduct(found);

      if (colorMode && Array.isArray(found.variants) && found.variants.length > 0) {
        const uniqueColors = [...new Set(found.variants.map((v) => v.color).filter(Boolean))];
        setSelectedColor((prevColor) => {
          if (prevColor && uniqueColors.includes(prevColor)) return prevColor;
          if (initialColorFromCard && uniqueColors.includes(initialColorFromCard)) return initialColorFromCard;
          const inStockVariant = found.variants.find((v) => v.color && v.stock > 0);
          return inStockVariant ? inStockVariant.color : (uniqueColors[0] || '');
        });
      } else {
        setSelectedColor('');
      }
    }
  }, [productId, products, initialColorFromCard]);

  // Reset size, quantity & scroll on product navigation
  useEffect(() => {
    setSize('');
    setSelectedColor(initialColorFromCard);
    setQuantity(1);
    window.scrollTo(0, 0);
  }, [productId, initialColorFromCard]);

  // Reset quantity to 1 whenever selected size or color changes
  useEffect(() => {
    setQuantity(1);
  }, [size, selectedColor]);

  // Keep main gallery image synced whenever product or selected color changes
  useEffect(() => {
    if (!productData) return;
    const colorMode = isColorWiseProduct(productData);
    const activeGallery = colorMode
      ? getColorImages(productData, selectedColor)
      : (productData.image || []);
    setImage((prev) => (activeGallery.includes(prev) ? prev : activeGallery[0] || ''));
  }, [productData, selectedColor]);

  if (!productData) {
    return <div className='opacity-0'></div>;
  }

  const hasVariants = Array.isArray(productData.variants) && productData.variants.length > 0;
  const hasColorVariants = isColorWiseProduct(productData);

  // Gallery images for current view (color-specific when color-wise, otherwise product images)
  const galleryImages = hasColorVariants
    ? getColorImages(productData, selectedColor)
    : (productData.image || []);

  // Unique colors with hex and total stock per color (only when color-wise)
  const colorOptions = hasColorVariants
    ? Array.from(
        productData.variants
          .filter((v) => v.color && v.color.trim() !== '')
          .reduce((map, v) => {
            if (!map.has(v.color)) {
              map.set(v.color, { name: v.color, hex: v.colorHex || '#000000', totalStock: 0 });
            }
            map.get(v.color).totalStock += Number(v.stock) || 0;
            return map;
          }, new Map())
          .values()
      )
    : [];

  // Variants to display as size options
  const activeVariants = hasVariants
    ? (hasColorVariants
        ? productData.variants.filter((v) => v.color === selectedColor)
        : productData.variants)
    : [];

  const selectedVariant = hasVariants && size
    ? activeVariants.find((v) => v.size === size) || null
    : null;

  // Compute display price (exact variant price if selected, or range if sizes vary)
  const pricePool = hasVariants
    ? (activeVariants.length > 0 ? activeVariants : productData.variants).map((v) => Number(v.price))
    : [Number(productData.price)];
  const minPrice = Math.min(...pricePool);
  const maxPrice = Math.max(...pricePool);

  const displayPrice = selectedVariant
    ? `${currency} ${selectedVariant.price}`
    : minPrice === maxPrice
      ? `${currency} ${minPrice}`
      : `${currency} ${minPrice} - ${currency} ${maxPrice}`;

  const totalActiveStock = activeVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  const isOutOfStock = hasVariants && (selectedVariant ? selectedVariant.stock <= 0 : totalActiveStock <= 0);

  const handleSelectColor = (colorName) => {
    setSelectedColor(colorName);
    setSize('');
  };

  const selectedLabel = selectedVariant
    ? (selectedVariant.color
        ? `${selectedVariant.color} - Size ${selectedVariant.size}`
        : `Size ${selectedVariant.size}`)
    : '';

  return (
    <div className='border-t-2 pt-10 transition-opacity ease-in duration-500 opacity-100'>

      {/* Product Details */}
      <div className='flex gap-8 lg:gap-12 flex-col sm:flex-row items-start'>

        {/* Product Images */}
        <div className='w-full sm:w-auto flex flex-col-reverse sm:flex-row gap-3 flex-shrink-0'>
          <div className='flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[480px] sm:w-20 w-full'>
            {galleryImages.map((item, index) => (
              <img
                onClick={() => setImage(item)}
                src={item}
                key={index}
                className={`w-16 h-20 sm:w-20 sm:h-24 object-cover rounded flex-shrink-0 cursor-pointer border-2 transition ${
                  image === item ? 'border-orange-500' : 'border-gray-200 hover:border-gray-400'
                }`}
                alt=""
              />
            ))}
          </div>

          <div className='w-full sm:w-[360px] md:w-[390px] lg:w-[420px] aspect-[4/5] max-h-[500px] bg-gray-50 rounded overflow-hidden border border-gray-100'>
            <img src={image || galleryImages[0] || ''} className='w-full h-full object-cover' alt="" />
          </div>
        </div>

        {/* Product Details */}
        <div className='flex-1'>
          {/* Category & Subcategory above Product Name */}
          <div className='flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500'>
            <span>{productData.category}</span>
            <span>/</span>
            <span className='text-gray-700 font-medium'>{productData.subCategory}</span>
          </div>

          <h1 className='font-medium text-2xl mt-2'>{productData.name}</h1>

          <div className='flex items-center gap-1 mt-2'>
            <img src={assets.star_icon} className='w-3.5' alt="" />
            <img src={assets.star_icon} className='w-3.5' alt="" />
            <img src={assets.star_icon} className='w-3.5' alt="" />
            <img src={assets.star_icon} className='w-3.5' alt="" />
            <img src={assets.star_dull_icon} className='w-3.5' alt="" />
            <p className='pl-2'>(120)</p>
          </div>

          <p className='mt-5 text-3xl font-medium'>{displayPrice}</p>

          <p className='mt-5 text-gray-500 md:w-4/5'>{productData.description}</p>

          {/* Color Selector (ONLY shown for color-wise products) */}
          {hasColorVariants && colorOptions.length > 0 && (
            <div className='flex flex-col gap-3 mt-7'>
              <p className='text-sm font-medium'>
                Select Color: <span className='text-gray-600 font-normal'>{selectedColor}</span>
              </p>
              <div className='flex flex-wrap gap-2'>
                {colorOptions.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type='button'
                      onClick={() => handleSelectColor(c.name)}
                      className={`flex items-center gap-2 border px-3 py-1.5 rounded text-sm cursor-pointer ${
                        active ? 'border-orange-500 bg-orange-50 font-medium' : 'border-gray-300 bg-white'
                      } ${c.totalStock === 0 ? 'opacity-50' : ''}`}
                    >
                      <span
                        className='w-4 h-4 rounded-full border border-gray-300 inline-block'
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className='flex flex-col gap-3 my-6'>
            <p className='text-sm font-medium'>Select Size</p>
            <div className='flex flex-wrap gap-2'>
              {hasVariants
                ? activeVariants.map((v) => {
                    const soldOut = v.stock <= 0;
                    const active = size === v.size;
                    return (
                      <button
                        key={v.size}
                        type='button'
                        disabled={soldOut}
                        onClick={() => setSize(v.size)}
                        className={`border py-2 px-4 text-sm flex flex-col items-center min-w-[64px] ${
                          soldOut
                            ? 'bg-gray-100 text-gray-400 border-gray-200 line-through cursor-not-allowed'
                            : active
                              ? 'border-orange-500 bg-orange-50 font-medium'
                              : 'bg-gray-100 border-gray-300 hover:border-gray-500'
                        }`}
                      >
                        <span>{v.size}</span>
                        <span className={`text-[10px] mt-0.5 ${soldOut ? 'text-red-400 no-underline' : 'text-gray-500'}`}>
                          {soldOut ? 'Out' : `Qty: ${v.stock}`}
                        </span>
                      </button>
                    );
                  })
                : productData.sizes.map((item, index) => (
                    <button
                      onClick={() => setSize(item)}
                      key={index}
                      className={`border py-2 px-4 bg-gray-100 ${size === item ? 'border-orange-500' : ''}`}
                    >
                      {item}
                    </button>
                  ))}
            </div>

            {/* Live Stock Availability Status */}
            {hasVariants && (
              <div className='mt-1 text-sm'>
                {selectedVariant ? (
                  selectedVariant.stock <= 0 ? (
                    <span className='inline-block px-2.5 py-1 rounded bg-red-50 text-red-600 font-medium'>
                      Out of Stock
                    </span>
                  ) : selectedVariant.stock <= 5 ? (
                    <span className='inline-block px-2.5 py-1 rounded bg-amber-50 text-amber-700 font-medium'>
                      Only {selectedVariant.stock} left in stock ({selectedLabel})
                    </span>
                  ) : (
                    <span className='inline-block px-2.5 py-1 rounded bg-green-50 text-green-700 font-medium'>
                      In Stock: {selectedVariant.stock} available ({selectedLabel})
                    </span>
                  )
                ) : (
                  <span className='text-gray-500 text-xs'>
                    {totalActiveStock > 0
                      ? hasColorVariants
                        ? `Select a size to see exact price & stock (${totalActiveStock} available in ${selectedColor})`
                        : `Select a size to see exact price & stock (${totalActiveStock} total available)`
                      : hasColorVariants
                        ? `Currently out of stock in ${selectedColor}`
                        : 'Currently out of stock'}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Quantity Stepper (shown once a size is selected and in stock) */}
          {size && !isOutOfStock && (
            <div className='flex items-center gap-4 mb-6'>
              <p className='text-sm font-medium text-gray-700'>Quantity</p>
              <div className='inline-flex items-center border border-gray-300 rounded overflow-hidden'>
                <button
                  type='button'
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  disabled={quantity <= 1}
                  className='w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-lg font-medium text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed'
                  aria-label='Decrease quantity'
                >
                  −
                </button>
                <span className='w-12 h-9 flex items-center justify-center text-sm font-semibold text-gray-900 bg-white border-x border-gray-300 select-none'>
                  {quantity}
                </span>
                <button
                  type='button'
                  onClick={() =>
                    setQuantity((prev) =>
                      selectedVariant ? Math.min(selectedVariant.stock, prev + 1) : prev + 1
                    )
                  }
                  disabled={Boolean(selectedVariant && quantity >= selectedVariant.stock)}
                  className='w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-lg font-medium text-gray-800 disabled:opacity-40 disabled:cursor-not-allowed'
                  aria-label='Increase quantity'
                >
                  +
                </button>
              </div>
              {selectedVariant && (
                <span className='text-xs text-gray-500'>Max: {selectedVariant.stock}</span>
              )}
            </div>
          )}

          <button
            onClick={async () => {
              const ok = await addToCart(
                productData._id,
                size,
                hasColorVariants ? selectedColor : '',
                quantity
              );
              if (ok) setQuantity(1);
            }}
            disabled={isOutOfStock}
            className='bg-black text-white px-8 py-3 text-sm active:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed'
          >
            {isOutOfStock ? 'OUT OF STOCK' : 'ADD TO CART'}
          </button>

          <hr className='mt-8 sm:w-4/5' />

          <div className='text-sm text-gray-500 mt-5 flex flex-col gap-1'>
            <p>100% Original Product.</p>
            <p>Cash on delivery is available on this product.</p>
            <p>Easy return and exchange policy within 7 days.</p>
          </div>
        </div>
      </div>

      {/* Description & Reviews Section */}
      <div className='mt-20'>
        <div className='flex'>
          <b className='border px-5 py-3 text-sm'>Description</b>
          <p className='border px-5 py-3 text-sm'>Reviews (120)</p>
        </div>

        <div className='flex flex-col gap-4 border px-6 py-6 text-sm text-gray-500'>
          <p>We bring you products that combine quality, style, and practicality in every detail.
            Designed to fit seamlessly into your everyday life, each item is crafted with care and tested for
            durability to ensure long-lasting use. Whether for yourself or as a gift,
            our products deliver the perfect balance of form and function.
          </p>
          <p>Discover a range of products made to meet your daily needs while adding a touch of convenience and elegance.
            With a focus on customer satisfaction, we offer items that are versatile,
            easy to use, and thoughtfully designed to suit a variety of lifestyles and preferences.
          </p>
        </div>
      </div>

      {/* Related Products Section */}
      <RelatedProducts category={productData.category} subcategory={productData.subCategory} />

    </div>
  );
};

export default Product
