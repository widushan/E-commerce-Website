import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { backendUrl, currency } from '../App'
import { toast } from 'react-toastify'

const AVAILABLE_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const List = ({ token }) => {

  const [list, setList] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editHasColors, setEditHasColors] = useState(false);
  const [editVariants, setEditVariants] = useState([]);
  const [saving, setSaving] = useState(false);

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

  const removeProduct = async (id) => {
    try {
      const response = await axios.post(backendUrl + '/api/product/remove', { id }, { headers: { token } });
      if (response.data.success) {
        toast.success(response.data.message);
        await fetchList();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const isColorWiseProduct = (product) => {
    if (typeof product.hasColors === 'boolean') return product.hasColors;
    return Array.isArray(product.variants) && product.variants.some((v) => v.color && v.color.trim() !== '');
  };

  const openVariantEditor = (product) => {
    const colorMode = isColorWiseProduct(product);
    setEditingProduct(product);
    setEditHasColors(colorMode);

    if (Array.isArray(product.variants) && product.variants.length > 0) {
      setEditVariants(product.variants.map((v) => ({
        color: v.color || '',
        colorHex: v.colorHex || '#000000',
        size: v.size,
        price: String(v.price),
        stock: String(v.stock)
      })));
    } else {
      const legacySizes = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes : ['M'];
      setEditVariants(legacySizes.map((size) => ({
        color: '',
        colorHex: '',
        size,
        price: String(product.price),
        stock: '0'
      })));
    }
  };

  const updateEditRow = (idx, field, value) => {
    setEditVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const addEditRow = () => {
    const last = editVariants[editVariants.length - 1];
    setEditVariants((prev) => [
      ...prev,
      {
        color: editHasColors ? (last?.color || '') : '',
        colorHex: editHasColors ? (last?.colorHex || '#000000') : '',
        size: 'M',
        price: last?.price || String(editingProduct?.price || ''),
        stock: '1'
      }
    ]);
  };

  const removeEditRow = (idx) => {
    setEditVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveVariants = async () => {
    if (!editingProduct) return;
    const payload = editVariants.map((v) => ({
      color: editHasColors ? v.color.trim() : '',
      colorHex: editHasColors ? v.colorHex : '',
      size: v.size,
      price: Number(v.price),
      stock: Number(v.stock)
    }));

    setSaving(true);
    try {
      const response = await axios.post(
        backendUrl + '/api/product/update-variants',
        { id: editingProduct._id, hasColors: editHasColors, variants: payload },
        { headers: { token } }
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setEditingProduct(null);
        await fetchList();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSaving(false);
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
                    onClick={() => openVariantEditor(item)}
                    className='text-xs px-2.5 py-1 border border-gray-300 rounded hover:bg-gray-100'
                  >
                    Edit Stock
                  </button>
                  <button
                    type='button'
                    onClick={() => removeProduct(item._id)}
                    className='text-red-600 hover:text-red-800 font-bold px-2 py-1'
                    title='Delete product'
                  >
                    X
                  </button>
                </div>
              </div>

              {/* Inline Inventory / Price Editor */}
              {editingProduct?._id === item._id && (
                <div className='border-t bg-gray-50 p-4'>
                  <div className='flex items-center justify-between mb-3'>
                    <p className='font-semibold text-gray-800'>
                      Edit {editHasColors ? 'Colors, Sizes, Prices & Stock' : 'Sizes, Prices & Stock'} — {item.name}
                    </p>
                    <button
                      type='button'
                      onClick={addEditRow}
                      className='text-xs px-2.5 py-1 bg-black text-white rounded'
                    >
                      + Add Row
                    </button>
                  </div>

                  <div className='flex flex-col gap-2'>
                    {editHasColors ? (
                      <>
                        <div className='grid grid-cols-[36px_1.3fr_80px_1fr_1fr_36px] gap-2 text-xs font-semibold text-gray-500'>
                          <span>Hex</span>
                          <span>Color</span>
                          <span>Size</span>
                          <span>Price ({currency})</span>
                          <span>Stock Qty</span>
                          <span></span>
                        </div>
                        {editVariants.map((row, idx) => (
                          <div key={idx} className='grid grid-cols-[36px_1.3fr_80px_1fr_1fr_36px] gap-2 items-center'>
                            <input
                              type="color"
                              value={row.colorHex}
                              onChange={(e) => updateEditRow(idx, 'colorHex', e.target.value)}
                              className='w-8 h-8 border rounded cursor-pointer'
                            />
                            <input
                              type="text"
                              value={row.color}
                              onChange={(e) => updateEditRow(idx, 'color', e.target.value)}
                              placeholder='Color name'
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            />
                            <select
                              value={row.size}
                              onChange={(e) => updateEditRow(idx, 'size', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            >
                              {AVAILABLE_SIZES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min="1"
                              value={row.price}
                              onChange={(e) => updateEditRow(idx, 'price', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            />
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={row.stock}
                              onChange={(e) => updateEditRow(idx, 'stock', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            />
                            <button
                              type='button'
                              onClick={() => removeEditRow(idx)}
                              className='text-red-500 hover:text-red-700 font-bold text-center'
                              title='Remove variant'
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </>
                    ) : (
                      <>
                        <div className='grid grid-cols-[90px_1fr_1fr_36px] gap-2 text-xs font-semibold text-gray-500'>
                          <span>Size</span>
                          <span>Price ({currency})</span>
                          <span>Stock Qty</span>
                          <span></span>
                        </div>
                        {editVariants.map((row, idx) => (
                          <div key={idx} className='grid grid-cols-[90px_1fr_1fr_36px] gap-2 items-center'>
                            <select
                              value={row.size}
                              onChange={(e) => updateEditRow(idx, 'size', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            >
                              {AVAILABLE_SIZES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min="1"
                              value={row.price}
                              onChange={(e) => updateEditRow(idx, 'price', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            />
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={row.stock}
                              onChange={(e) => updateEditRow(idx, 'stock', e.target.value)}
                              className='px-2 py-1 border border-gray-300 rounded text-sm bg-white'
                            />
                            <button
                              type='button'
                              onClick={() => removeEditRow(idx)}
                              className='text-red-500 hover:text-red-700 font-bold text-center'
                              title='Remove size'
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  <div className='flex gap-2 mt-4'>
                    <button
                      type='button'
                      disabled={saving}
                      onClick={saveVariants}
                      className='px-4 py-1.5 bg-black text-white text-xs rounded disabled:opacity-50'
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type='button'
                      onClick={() => setEditingProduct(null)}
                      className='px-4 py-1.5 border border-gray-300 bg-white text-xs rounded'
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
};

export default List
