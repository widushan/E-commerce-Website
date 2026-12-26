import React, { useContext } from 'react'
import { ShopContext } from '../context/ShopContext'
import { Link } from 'react-router-dom'

const ProductItem = ({ id, image, name, price, variants }) => {

  const { currency } = useContext(ShopContext);

  const hasVariants = Array.isArray(variants) && variants.length > 0;
  const prices = hasVariants ? variants.map((v) => Number(v.price)).filter((p) => !Number.isNaN(p)) : [];
  const minPrice = prices.length > 0 ? Math.min(...prices) : price;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : price;
  const totalStock = hasVariants ? variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0) : null;
  const uniqueColors = hasVariants
    ? Array.from(
        new Map(
          variants
            .filter((v) => v.color && v.color.trim() !== '')
            .map((v) => [v.color, v.colorHex || '#000000'])
        ).entries()
      )
    : [];

  return (
    <Link className='text-gray-700 cursor-pointer' to={`/product/${id}`}>
      <div className='overflow-hidden relative'>
        <img className='hover:scale-110 transition ease-in-out' src={image?.[0]} alt="" />
        {totalStock === 0 && (
          <span className='absolute top-2 left-2 bg-red-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded'>
            OUT OF STOCK
          </span>
        )}
      </div>
      <p className='pt-3 pb-1 text-sm'>{name}</p>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-sm font-medium'>
          {minPrice === maxPrice ? `${currency} ${minPrice}` : `${currency} ${minPrice} - ${maxPrice}`}
        </p>
        {uniqueColors.length > 0 && (
          <div className='flex items-center gap-1'>
            {uniqueColors.slice(0, 5).map(([colorName, hex]) => (
              <span
                key={colorName}
                title={colorName}
                className='w-3 h-3 rounded-full border border-gray-300 inline-block'
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProductItem
