import React, { useContext, useEffect, useState } from 'react'
import { ShopContext } from '../context/ShopContext'
import { Link } from 'react-router-dom'

const ProductItem = ({ id, image, name, price, variants }) => {

  const {
    currency,
    products,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    getColorImages
  } = useContext(ShopContext);

  const fullProduct = products.find((p) => p._id === id) || { _id: id, image, name, price, variants };
  const activeVariants = variants || fullProduct.variants;

  const hasVariants = Array.isArray(activeVariants) && activeVariants.length > 0;
  const uniqueColors = hasVariants
    ? Array.from(
        new Map(
          activeVariants
            .filter((v) => v.color && v.color.trim() !== '')
            .map((v) => [v.color, v.colorHex || '#000000'])
        ).entries()
      )
    : [];

  const [selectedColor, setSelectedColor] = useState(uniqueColors[0]?.[0] || '');

  useEffect(() => {
    if (uniqueColors.length > 0) {
      const names = uniqueColors.map(([c]) => c);
      if (!selectedColor || !names.includes(selectedColor)) {
        setSelectedColor(names[0]);
      }
    } else if (selectedColor !== '') {
      setSelectedColor('');
    }
  }, [id, uniqueColors.length]);

  const prices = hasVariants
    ? (selectedColor
        ? activeVariants.filter((v) => v.color === selectedColor)
        : activeVariants
      )
        .map((v) => Number(v.price))
        .filter((p) => !Number.isNaN(p))
    : [];
  const minPrice = prices.length > 0 ? Math.min(...prices) : price;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : price;
  const totalStock = hasVariants ? activeVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0) : null;

  // Use images for the currently active color dot (falling back to product images)
  const imagesArr = selectedColor
    ? getColorImages(fullProduct, selectedColor)
    : (Array.isArray(image) ? image : []);

  const primaryImage = imagesArr[0] || '';
  const secondaryImage = imagesArr.length > 1 ? imagesArr[1] : null;
  const wishlisted = isInWishlist(id);

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(id);
  };

  const handleQuickViewClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct(fullProduct);
  };

  const handleColorDotClick = (e, colorName) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedColor(colorName);
  };

  return (
    <Link
      className='text-gray-700 cursor-pointer block'
      to={`/product/${id}`}
      state={selectedColor ? { selectedColor } : undefined}
    >
      <div className='group overflow-hidden relative bg-gray-100'>
        {/* Primary Image (1st image of selected color or product) */}
        <img
          className={`w-full h-auto object-cover transition-all duration-500 ease-in-out ${
            secondaryImage
              ? 'group-hover:opacity-0 group-hover:scale-105'
              : 'group-hover:scale-110'
          }`}
          src={primaryImage}
          alt={name || ''}
        />

        {/* Secondary Hover Image (2nd image of selected color or product) */}
        {secondaryImage && (
          <img
            className='absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 ease-in-out'
            src={secondaryImage}
            alt={name ? `${name} alternate view` : ''}
          />
        )}

        {/* Out of Stock Badge */}
        {totalStock === 0 && (
          <span className='absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded'>
            OUT OF STOCK
          </span>
        )}

        {/* Hover Action Icons: Wishlist (Heart) & Quick Image View (Eye) */}
        <div className='absolute top-2.5 right-2.5 z-10 flex flex-col gap-2'>
          <button
            type='button'
            onClick={handleWishlistClick}
            title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full bg-white/95 shadow-md flex items-center justify-center transition-all duration-300 hover:scale-110 ${
              wishlisted
                ? 'opacity-100 translate-x-0 text-red-500'
                : 'opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 text-gray-700 hover:text-red-500'
            }`}
          >
            {wishlisted ? (
              <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' className='w-4 h-4'>
                <path d='M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z' />
              </svg>
            ) : (
              <svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' strokeWidth={1.8} stroke='currentColor' className='w-4 h-4'>
                <path strokeLinecap='round' strokeLinejoin='round' d='M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z' />
              </svg>
            )}
          </button>

          <button
            type='button'
            onClick={handleQuickViewClick}
            title='Quick view images'
            aria-label='Quick view images'
            className='w-9 h-9 rounded-full bg-white/95 shadow-md flex items-center justify-center text-gray-700 hover:text-black hover:scale-110 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 delay-75'
          >
            <svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' strokeWidth={1.8} stroke='currentColor' className='w-4 h-4'>
              <path strokeLinecap='round' strokeLinejoin='round' d='M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z' />
              <path strokeLinecap='round' strokeLinejoin='round' d='M15 12a3 3 0 11-6 0 3 3 0 016 0z' />
            </svg>
          </button>
        </div>
      </div>

      <p className='pt-3 pb-1 text-sm'>{name}</p>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-sm font-medium'>
          {minPrice === maxPrice ? `${currency} ${minPrice}` : `${currency} ${minPrice} - ${maxPrice}`}
        </p>
        {uniqueColors.length > 0 && (
          <div className='flex items-center gap-1.5'>
            {uniqueColors.slice(0, 6).map(([colorName, hex]) => {
              const isSelected = selectedColor === colorName;
              return (
                <button
                  key={colorName}
                  type='button'
                  title={colorName}
                  aria-label={`Select color ${colorName}`}
                  onClick={(e) => handleColorDotClick(e, colorName)}
                  className={`w-4 h-4 rounded-full border transition-transform ${
                    isSelected
                      ? 'ring-2 ring-offset-1 ring-gray-800 border-gray-400 scale-110'
                      : 'border-gray-300 hover:scale-110'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProductItem
