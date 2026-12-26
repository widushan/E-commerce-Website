import React, { useContext } from 'react'
import { ShopContext } from '../context/ShopContext'
import Title from '../components/Title'
import ProductItem from '../components/ProductItem'

const Wishlist = () => {

  const { products, wishlist, navigate } = useContext(ShopContext);

  const wishlistedProducts = products.filter((item) => wishlist.includes(item._id));

  return (
    <div className='border-t pt-14 min-h-[60vh]'>
      <div className='text-2xl mb-6'>
        <Title text1={'MY'} text2={'WISHLIST'} />
      </div>

      {wishlistedProducts.length === 0 ? (
        <div className='text-center py-16 text-gray-500'>
          <p className='text-base mb-4'>Your wishlist is currently empty.</p>
          <button
            type='button'
            onClick={() => navigate('/collection')}
            className='bg-black text-white px-6 py-2.5 text-sm hover:bg-gray-800'
          >
            BROWSE COLLECTION
          </button>
        </div>
      ) : (
        <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'>
          {wishlistedProducts.map((item) => (
            <ProductItem
              key={item._id}
              id={item._id}
              image={item.image}
              name={item.name}
              price={item.price}
              variants={item.variants}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist
