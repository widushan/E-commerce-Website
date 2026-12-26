import React, { useContext, useEffect, useState } from 'react'
import { ShopContext } from '../context/ShopContext'

const ProductImageModal = () => {

  const {
    quickViewProduct,
    setQuickViewProduct,
    currency,
    navigate,
    toggleWishlist,
    isInWishlist,
    isColorWiseProduct,
    getColorImages
  } = useContext(ShopContext);

  const [selectedColor, setSelectedColor] = useState('ALL');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor('ALL');
      setCurrentIndex(0);
    }
  }, [quickViewProduct]);

  const hasColors = quickViewProduct ? isColorWiseProduct(quickViewProduct) : false;
  const colorTabs = hasColors && Array.isArray(quickViewProduct?.colors)
    ? quickViewProduct.colors.filter((c) => Array.isArray(c.images) && c.images.length > 0)
    : [];

  const activeImages = !quickViewProduct
    ? []
    : selectedColor !== 'ALL' && hasColors
      ? getColorImages(quickViewProduct, selectedColor)
      : (Array.isArray(quickViewProduct.image) ? quickViewProduct.image : []);

  const safeIndex = activeImages.length > 0 ? Math.min(currentIndex, activeImages.length - 1) : 0;

  useEffect(() => {
    if (!quickViewProduct) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setQuickViewProduct(null);
      } else if (e.key === 'ArrowRight' && activeImages.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % activeImages.length);
      } else if (e.key === 'ArrowLeft' && activeImages.length > 1) {
        setCurrentIndex((prev) => (prev - 1 + activeImages.length) % activeImages.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quickViewProduct, activeImages.length, setQuickViewProduct]);

  if (!quickViewProduct) return null;

  const hasVariants = Array.isArray(quickViewProduct.variants) && quickViewProduct.variants.length > 0;
  const prices = hasVariants
    ? quickViewProduct.variants.map((v) => Number(v.price)).filter((p) => !Number.isNaN(p))
    : [Number(quickViewProduct.price)];
  const minPrice = prices.length > 0 ? Math.min(...prices) : quickViewProduct.price;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : quickViewProduct.price;
  const priceLabel = minPrice === maxPrice ? `${currency} ${minPrice}` : `${currency} ${minPrice} - ${maxPrice}`;

  const wishlisted = isInWishlist(quickViewProduct._id);

  const handlePrev = () => {
    if (activeImages.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + activeImages.length) % activeImages.length);
  };

  const handleNext = () => {
    if (activeImages.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % activeImages.length);
  };

  const handleColorFilter = (colorName) => {
    setSelectedColor(colorName);
    setCurrentIndex(0);
  };

  const handleViewDetails = () => {
    const id = quickViewProduct._id;
    setQuickViewProduct(null);
    navigate(`/product/${id}`);
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4'
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className='bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 relative'
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className='flex items-start justify-between gap-4 mb-3'>
          <div>
            <h3 className='text-lg font-semibold text-gray-900'>{quickViewProduct.name}</h3>
            <p className='text-sm font-medium text-gray-600'>{priceLabel}</p>
          </div>
          <button
            type='button'
            onClick={() => setQuickViewProduct(null)}
            className='w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-black'
            aria-label='Close image viewer'
          >
            ✕
          </button>
        </div>

        {/* Optional Color Filter Pills for Color-wise Products */}
        {colorTabs.length > 1 && (
          <div className='flex flex-wrap items-center gap-2 mb-3'>
            <button
              type='button'
              onClick={() => handleColorFilter('ALL')}
              className={`text-xs px-2.5 py-1 rounded border ${
                selectedColor === 'ALL' ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              All Colors
            </button>
            {colorTabs.map((c) => (
              <button
                key={c.name}
                type='button'
                onClick={() => handleColorFilter(c.name)}
                className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded border ${
                  selectedColor === c.name ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300'
                }`}
              >
                <span className='w-3 h-3 rounded-full border border-gray-300' style={{ backgroundColor: c.hex || '#000' }} />
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Main Image Viewer */}
        <div className='relative bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center min-h-[300px] sm:min-h-[420px]'>
          {activeImages[safeIndex] ? (
            <img
              src={activeImages[safeIndex]}
              alt={quickViewProduct.name || ''}
              className='max-h-[60vh] w-auto object-contain'
            />
          ) : (
            <p className='text-sm text-gray-400'>No image available</p>
          )}

          {activeImages.length > 1 && (
            <>
              <button
                type='button'
                onClick={handlePrev}
                className='absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow hover:bg-white flex items-center justify-center text-lg font-bold text-gray-800'
                aria-label='Previous image'
              >
                ‹
              </button>
              <button
                type='button'
                onClick={handleNext}
                className='absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 shadow hover:bg-white flex items-center justify-center text-lg font-bold text-gray-800'
                aria-label='Next image'
              >
                ›
              </button>
              <span className='absolute bottom-3 right-3 bg-black/70 text-white text-xs px-2.5 py-1 rounded-full'>
                {safeIndex + 1} / {activeImages.length}
              </span>
            </>
          )}
        </div>

        {/* Thumbnails Strip */}
        {activeImages.length > 1 && (
          <div className='flex gap-2 mt-3 overflow-x-auto pb-1'>
            {activeImages.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type='button'
                onClick={() => setCurrentIndex(idx)}
                className={`flex-shrink-0 w-16 h-16 rounded overflow-hidden border-2 transition ${
                  idx === safeIndex ? 'border-black' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={imgUrl} alt="" className='w-full h-full object-cover' />
              </button>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className='flex items-center justify-between gap-3 mt-4 pt-3 border-t'>
          <button
            type='button'
            onClick={() => toggleWishlist(quickViewProduct._id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm border rounded transition ${
              wishlisted
                ? 'border-red-300 bg-red-50 text-red-600'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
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
            <span>{wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
          </button>

          <button
            type='button'
            onClick={handleViewDetails}
            className='px-5 py-2 text-sm bg-black text-white rounded hover:bg-gray-800'
          >
            View Product Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductImageModal
