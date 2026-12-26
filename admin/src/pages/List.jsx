import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { backendUrl, currency } from '../App'
import { toast } from 'react-toastify'

const List = ({ token }) => {

  const [list, setList] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  const fetchList = async () => {
    try {
      const response = await axios.get(backendUrl + '/api/product/list');
      if (response.data.success) {
        setList(response.data.products);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const confirmRemoveProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await axios.post(
        backendUrl + '/api/product/remove',
        { id: deleteTarget._id },
        { headers: { token } }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setDeleteTarget(null);
        await fetchList();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setDeleting(false);
    }
  };

  const formatPriceRange = (item) => {
    if (Array.isArray(item.variants) && item.variants.length > 0) {
      const prices = item.variants.map((v) => Number(v.price)).filter((p) => !Number.isNaN(p));
      if (prices.length > 0) {
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `${currency} ${min}` : `${currency} ${min} - ${max}`;
      }
    }
    return `${currency} ${item.price}`;
  };

  useEffect(() => {
    fetchList();
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !deleting) {
        setDeleteTarget(null);
      }
    };
    if (deleteTarget) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deleting]);

  return (
    <>
      <p className='text-2xl font-bold mb-3'>All Products List</p>

      <div className='flex flex-col gap-2'>
        {/* List Table Title */}
        <div className='hidden md:grid grid-cols-[0.8fr_2.4fr_1fr_1.4fr_1.5fr_1.2fr] items-center py-2 px-3 border bg-gray-100 text-sm'>
          <b>Image</b>
          <b>Name</b>
          <b>Category</b>
          <b>Price</b>
          <b>Stock / Variants</b>
          <b className='text-center'>Action</b>
        </div>

        {/* Product List */}
        {list.map((item) => {
          const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
          const totalStock = hasVariants
            ? item.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
            : null;
          const uniqueColors = hasVariants
            ? Array.from(
                new Map(
                  item.variants
                    .filter((v) => v.color && v.color.trim() !== '')
                    .map((v) => [v.color, v.colorHex || '#000000'])
                ).entries()
              )
            : [];

          return (
            <div key={item._id} className='border bg-white text-sm'>
              <div className='grid grid-cols-[1fr_2fr_1fr] md:grid-cols-[0.8fr_2.4fr_1fr_1.4fr_1.5fr_1.2fr] items-center gap-2 py-2 px-3'>
                <img src={item.image?.[0]} alt="" className='w-12 h-12 object-cover rounded' />
                <div>
                  <p className='font-medium text-gray-800'>{item.name}</p>
                  <p className='text-[11px] text-gray-400'>{item.subCategory}</p>
                  {uniqueColors.length > 0 && (
                    <div className='flex items-center gap-1.5 mt-1 flex-wrap'>
                      {uniqueColors.map(([colorName, hex]) => (
                        <span key={colorName} className='inline-flex items-center gap-1 text-[11px] bg-gray-100 px-1.5 py-0.5 rounded'>
                          <span className='w-2.5 h-2.5 rounded-full border border-gray-300' style={{ backgroundColor: hex }} />
                          {colorName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p>{item.category}</p>
                <p>{formatPriceRange(item)}</p>
                <div>
                  {hasVariants ? (
                    <div className='flex flex-col gap-0.5'>
                      <span className={`text-xs font-semibold ${totalStock === 0 ? 'text-red-600' : totalStock <= 5 ? 'text-amber-600' : 'text-green-700'}`}>
                        Total: {totalStock} in stock
                      </span>
                      <span className='text-[11px] text-gray-500'>
                        {item.variants.length} {uniqueColors.length > 0 ? 'variant(s)' : 'size(s)'}
                      </span>
                    </div>
                  ) : (
                    <span className='text-xs text-gray-400'>No stock set</span>
                  )}
                </div>
                <div className='flex items-center justify-end md:justify-center gap-2'>
                  <button
                    type='button'
                    onClick={() => navigate(`/edit/${item._id}`)}
                    className='text-xs px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-100 font-medium'
                  >
                    Edit
                  </button>
                  <button
                    type='button'
                    onClick={() => setDeleteTarget(item)}
                    className='text-red-600 hover:text-red-800 font-bold px-2 py-1'
                    title='Delete product'
                  >
                    X
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4'
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className='bg-white rounded-lg shadow-xl max-w-md w-full p-6'
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className='text-lg font-bold text-gray-900 mb-2'>Delete Product?</h3>
            <p className='text-sm text-gray-600 mb-4'>
              Are you sure you want to permanently delete this product? This action cannot be undone.
            </p>

            <div className='flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-md mb-5'>
              <img
                src={deleteTarget.image?.[0]}
                alt=""
                className='w-12 h-12 object-cover rounded border'
              />
              <div className='min-w-0'>
                <p className='font-medium text-gray-800 truncate'>{deleteTarget.name}</p>
                <p className='text-xs text-gray-500'>
                  {deleteTarget.category} · {deleteTarget.subCategory} · {formatPriceRange(deleteTarget)}
                </p>
              </div>
            </div>

            <div className='flex justify-end gap-3'>
              <button
                type='button'
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className='px-4 py-2 text-sm border border-gray-300 rounded bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={deleting}
                onClick={confirmRemoveProduct}
                className='px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50'
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default List
