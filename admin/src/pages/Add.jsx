import React, { useState } from 'react'
import { assets } from '../assets/assets'
import axios from 'axios'
import { backendUrl, currency } from '../App'
import { toast } from 'react-toastify'

const AVAILABLE_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const createEmptyColorGroup = (defaultName = '', defaultHex = '#000000') => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  color: defaultName,
  colorHex: defaultHex,
  images: [false, false, false, false],
  sizes: {} // { [size]: { price: string, stock: string } }
});

const Add = ({ token }) => {

  // Product variant mode: false = size-only (no colors), true = color-wise (images + sizes per color)
  const [hasColors, setHasColors] = useState(false);

  // Images for non-color products
  const [image1, setImage1] = useState(false);
  const [image2, setImage2] = useState(false);
  const [image3, setImage3] = useState(false);
  const [image4, setImage4] = useState(false);

  const [name, setName] = useState('');
  const [defaultPrice, setDefaultPrice] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Men');
  const [subCategory, setSubCategory] = useState('Topwear');
  const [bestseller, setBestseller] = useState(false);
  const [loading, setLoading] = useState(false);

  // Size-only state (when hasColors === false): { [size]: { price: string, stock: string } }
  const [simpleSizes, setSimpleSizes] = useState({});

  // Color-wise state (when hasColors === true)
  const [colorGroups, setColorGroups] = useState([createEmptyColorGroup()]);

  // ---- Simple (without colors) handlers ----
  const toggleSimpleSize = (size) => {
    setSimpleSizes((prev) => {
      const next = { ...prev };
      if (next[size]) {
        delete next[size];
      } else {
        next[size] = { price: defaultPrice || '', stock: '1' };
      }
      return next;
    });
  };

  const updateSimpleSizeField = (size, field, value) => {
    setSimpleSizes((prev) => ({
      ...prev,
      [size]: {
        ...prev[size],
        [field]: value
      }
    }));
  };

  // ---- Color-wise handlers ----
  const addColorGroup = () => {
    setColorGroups((prev) => [...prev, createEmptyColorGroup()]);
  };

  const removeColorGroup = (groupId) => {
    if (colorGroups.length === 1) {
      toast.error('At least one color is required in Color-wise mode');
      return;
    }
    setColorGroups((prev) => prev.filter((g) => g.id !== groupId));
  };

  const updateColorField = (groupId, field, value) => {
    setColorGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, [field]: value } : g))
    );
  };

  const updateColorImage = (groupId, imgIndex, file) => {
    setColorGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextImages = [...g.images];
        nextImages[imgIndex] = file || false;
        return { ...g, images: nextImages };
      })
    );
  };

  const getSuggestedPriceForSize = (size) => {
    for (const group of colorGroups) {
      if (group.sizes[size]?.price) {
        return group.sizes[size].price;
      }
    }
    return defaultPrice || '';
  };

  const toggleSizeForColor = (groupId, size) => {
    const suggestedPrice = getSuggestedPriceForSize(size);
    setColorGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextSizes = { ...g.sizes };
        if (nextSizes[size]) {
          delete nextSizes[size];
        } else {
          nextSizes[size] = { price: suggestedPrice, stock: '1' };
        }
        return { ...g, sizes: nextSizes };
      })
    );
  };

  const updateSizeVariantField = (groupId, size, field, value) => {
    setColorGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          sizes: {
            ...g.sizes,
            [size]: {
              ...g.sizes[size],
              [field]: value
            }
          }
        };
      })
    );
  };

  const applyDefaultPriceToAll = () => {
    if (!defaultPrice || Number(defaultPrice) <= 0) {
      toast.error('Enter a valid default price first');
      return;
    }
    if (hasColors) {
      setColorGroups((prev) =>
        prev.map((g) => {
          const updatedSizes = {};
          for (const [size, data] of Object.entries(g.sizes)) {
            updatedSizes[size] = { ...data, price: defaultPrice };
          }
          return { ...g, sizes: updatedSizes };
        })
      );
    } else {
      setSimpleSizes((prev) => {
        const updated = {};
        for (const [size, data] of Object.entries(prev)) {
          updated[size] = { ...data, price: defaultPrice };
        }
        return updated;
      });
    }
    toast.info(`Applied ${currency} ${defaultPrice} to all selected sizes`);
  };

  const copySizePricesToAllColors = (sourceGroup) => {
    setColorGroups((prev) =>
      prev.map((g) => {
        if (g.id === sourceGroup.id) return g;
        const updatedSizes = { ...g.sizes };
        for (const [size, data] of Object.entries(updatedSizes)) {
          if (sourceGroup.sizes[size]?.price) {
            updatedSizes[size] = { ...data, price: sourceGroup.sizes[size].price };
          }
        }
        return { ...g, sizes: updatedSizes };
      })
    );
    toast.info('Copied matching size prices to other colors');
  };

  // Build flat variants list for current mode
  const allVariants = hasColors
    ? colorGroups.flatMap((g) =>
        AVAILABLE_SIZES.filter((s) => g.sizes[s]).map((s) => ({
          color: g.color.trim(),
          colorHex: g.colorHex,
          size: s,
          price: Number(g.sizes[s].price),
          stock: Number(g.sizes[s].stock)
        }))
      )
    : AVAILABLE_SIZES.filter((s) => simpleSizes[s]).map((s) => ({
        color: '',
        colorHex: '',
        size: s,
        price: Number(simpleSizes[s].price),
        stock: Number(simpleSizes[s].stock)
      }));

  const validPrices = allVariants.map((v) => v.price).filter((p) => !Number.isNaN(p) && p > 0);
  const totalStock = allVariants.reduce((sum, v) => sum + (Number.isNaN(v.stock) ? 0 : Math.max(0, v.stock)), 0);
  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
  const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : null;

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (hasColors) {
      for (let i = 0; i < colorGroups.length; i++) {
        const grp = colorGroups[i];
        if (!grp.color.trim()) {
          toast.error(`Please enter a color name for Color #${i + 1}`);
          return;
        }
        const hasAnyImage = grp.images.some(Boolean);
        if (!hasAnyImage) {
          toast.error(`Please upload at least one image for color "${grp.color.trim()}"`);
          return;
        }
        const hasAnySize = Object.keys(grp.sizes).length > 0;
        if (!hasAnySize) {
          toast.error(`Please select at least one size for color "${grp.color.trim()}"`);
          return;
        }
      }
    } else {
      if (!image1 && !image2 && !image3 && !image4) {
        toast.error('Please upload at least one product image');
        return;
      }
    }

    if (allVariants.length === 0) {
      toast.error(hasColors ? 'Please select at least one size under a color' : 'Please select at least one size');
      return;
    }

    const seenKeys = new Set();
    for (const v of allVariants) {
      const label = v.color ? `${v.color} - Size ${v.size}` : `Size ${v.size}`;
      if (Number.isNaN(v.price) || v.price <= 0) {
        toast.error(`Please enter a valid price for ${label}`);
        return;
      }
      if (Number.isNaN(v.stock) || v.stock < 0 || !Number.isInteger(v.stock)) {
        toast.error(`Please enter a valid whole-number quantity for ${label}`);
        return;
      }
      const key = `${v.color.toLowerCase()}::${v.size.toLowerCase()}`;
      if (seenKeys.has(key)) {
        toast.error(`Duplicate entry detected for ${label}`);
        return;
      }
      seenKeys.add(key);
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', String(minPrice));
      formData.append('category', category);
      formData.append('subCategory', subCategory);
      formData.append('hasColors', String(hasColors));
      formData.append('variants', JSON.stringify(allVariants));
      formData.append('bestseller', bestseller);

      if (hasColors) {
        const meta = colorGroups.map((g) => ({
          color: g.color.trim(),
          colorHex: g.colorHex
        }));
        formData.append('colorGroupsMeta', JSON.stringify(meta));
        colorGroups.forEach((g, idx) => {
          g.images.forEach((file) => {
            if (file) {
              formData.append(`colorImages_${idx}`, file);
            }
          });
        });
      } else {
        image1 && formData.append('image1', image1);
        image2 && formData.append('image2', image2);
        image3 && formData.append('image3', image3);
        image4 && formData.append('image4', image4);
      }

      const response = await axios.post(backendUrl + '/api/product/add', formData, { headers: { token } });

      if (response.data.success) {
        toast.success(response.data.message);
        setName('');
        setDescription('');
        setImage1(false);
        setImage2(false);
        setImage3(false);
        setImage4(false);
        setDefaultPrice('');
        setCategory('Men');
        setSubCategory('Topwear');
        setSimpleSizes({});
        setColorGroups([createEmptyColorGroup()]);
        setBestseller(false);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedSimpleSizes = AVAILABLE_SIZES.filter((s) => simpleSizes[s]);

  return (
    <form onSubmit={onSubmitHandler} className='flex flex-col w-full items-start gap-4 pb-10'>

      {/* Product Color Mode Selector */}
      <div className='w-full max-w-[680px] p-4 bg-white border border-gray-300 rounded-lg'>
        <p className='font-semibold text-gray-800 mb-2'>Does this product have multiple colors?</p>
        <div className='flex flex-wrap gap-3'>
          <button
            type='button'
            onClick={() => setHasColors(false)}
            className={`px-4 py-2 rounded border text-sm font-medium transition ${
              !hasColors
                ? 'bg-black text-white border-black'
                : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
            }`}
          >
            No Colors (Sizes, Prices & Stock Only)
          </button>
          <button
            type='button'
            onClick={() => setHasColors(true)}
            className={`px-4 py-2 rounded border text-sm font-medium transition ${
              hasColors
                ? 'bg-black text-white border-black'
                : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
            }`}
          >
            Color-wise (Images, Sizes, Prices & Stock per Color)
          </button>
        </div>
      </div>

      {/* General Image Upload (Only shown when NOT color-wise) */}
      {!hasColors && (
        <div>
          <p className='mb-2 font-medium'>Upload Product Images</p>
          <div className='flex gap-2'>
            {[
              { id: 'image1', file: image1, setter: setImage1 },
              { id: 'image2', file: image2, setter: setImage2 },
              { id: 'image3', file: image3, setter: setImage3 },
              { id: 'image4', file: image4, setter: setImage4 },
            ].map(({ id, file, setter }) => (
              <div key={id} className='relative'>
                <label htmlFor={id}>
                  <img
                    className='w-20 h-20 object-cover cursor-pointer border rounded'
                    src={!file ? assets.upload_area : URL.createObjectURL(file)}
                    alt=""
                  />
                  <input onChange={(e) => setter(e.target.files[0] || false)} type="file" id={id} hidden />
                </label>
                {file && (
                  <button
                    type='button'
                    onClick={() => setter(false)}
                    className='absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center'
                    title='Remove image'
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className='w-full'>
        <p className='mb-2 font-medium'>Product Name</p>
        <input onChange={(e) => setName(e.target.value)} value={name} className='w-full max-w-[550px] px-3 py-2 border border-gray-300 rounded' type="text" placeholder='Type here' required />
      </div>

      <div className='w-full'>
        <p className='mb-2 font-medium'>Product Description</p>
        <textarea onChange={(e) => setDescription(e.target.value)} value={description} className='w-full max-w-[550px] px-3 py-2 border border-gray-300 rounded' rows={3} placeholder='Write Content here' required />
      </div>

      <div className='flex flex-col sm:flex-row gap-4 w-full sm:gap-8 items-start sm:items-end'>
        <div>
          <p className='mb-2 font-medium'>Product Category</p>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className='w-full px-3 py-2 border border-gray-300 rounded bg-white'>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Kids">Kids</option>
          </select>
        </div>

        <div>
          <p className='mb-2 font-medium'>Product Subcategory</p>
          <select value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className='w-full px-3 py-2 border border-gray-300 rounded bg-white'>
            <option value="Topwear">Topwear</option>
            <option value="Bottomwear">Bottomwear</option>
            <option value="Winterwear">Winterwear</option>
          </select>
        </div>

        <div>
          <p className='mb-2 font-medium'>Default Price ({currency})</p>
          <div className='flex gap-2'>
            <input
              onChange={(e) => setDefaultPrice(e.target.value)}
              value={defaultPrice}
              className='w-full px-3 py-2 sm:w-[140px] border border-gray-300 rounded'
              type="number"
              min="1"
              placeholder='e.g. 1800'
            />
            <button
              type='button'
              onClick={applyDefaultPriceToAll}
              className='px-3 py-2 text-xs border border-gray-400 rounded bg-white hover:bg-gray-100 whitespace-nowrap'
            >
              Apply to All
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: WITHOUT COLORS — Sizes, Prices & Quantities Only */}
      {!hasColors && (
        <div className='w-full max-w-[680px] mt-2 border border-gray-300 rounded-lg p-4 bg-white shadow-sm'>
          <p className='font-semibold text-gray-800 mb-1'>Product Sizes, Prices & Stock Quantities</p>
          <p className='text-xs text-gray-500 mb-3'>Select sizes and enter the price and available quantity for each size.</p>

          <div className='flex gap-2 flex-wrap mb-3'>
            {AVAILABLE_SIZES.map((size) => {
              const active = Boolean(simpleSizes[size]);
              return (
                <button
                  key={size}
                  type='button'
                  onClick={() => toggleSimpleSize(size)}
                  className={`${active ? 'bg-pink-100 border-pink-400 text-gray-900 font-medium' : 'bg-slate-100 border-gray-200 text-gray-600'} border px-3.5 py-1.5 rounded text-sm cursor-pointer`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {selectedSimpleSizes.length > 0 && (
            <div className='border-t pt-3 mt-2'>
              <div className='grid grid-cols-[70px_1fr_1fr] gap-2 text-xs font-semibold text-gray-500 mb-2 px-1'>
                <span>Size</span>
                <span>Price ({currency})</span>
                <span>Quantity (Stock)</span>
              </div>
              <div className='flex flex-col gap-2'>
                {selectedSimpleSizes.map((size) => (
                  <div key={size} className='grid grid-cols-[70px_1fr_1fr] gap-2 items-center'>
                    <span className='inline-block text-center bg-gray-100 border border-gray-200 rounded py-1.5 text-sm font-medium text-gray-800'>
                      {size}
                    </span>
                    <input
                      type="number"
                      min="1"
                      required
                      value={simpleSizes[size].price}
                      onChange={(e) => updateSimpleSizeField(size, 'price', e.target.value)}
                      placeholder={`Price for ${size}`}
                      className='px-3 py-1.5 border border-gray-300 rounded text-sm'
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={simpleSizes[size].stock}
                      onChange={(e) => updateSimpleSizeField(size, 'stock', e.target.value)}
                      placeholder='Qty'
                      className='px-3 py-1.5 border border-gray-300 rounded text-sm'
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: COLOR-WISE — Images, Sizes, Prices & Quantities per Color */}
      {hasColors && (
        <div className='w-full max-w-[680px] mt-2'>
          <div className='flex items-center justify-between mb-3'>
            <div>
              <p className='font-semibold text-gray-800'>Color-wise Images, Sizes, Prices & Stock Quantities</p>
              <p className='text-xs text-gray-500'>Add each color with its own photos, available sizes, per-size price, and stock quantity.</p>
            </div>
            <button
              type='button'
              onClick={addColorGroup}
              className='px-3 py-1.5 text-sm bg-black text-white rounded hover:bg-gray-800 whitespace-nowrap'
            >
              + Add Color
            </button>
          </div>

          <div className='flex flex-col gap-4'>
            {colorGroups.map((group, groupIndex) => {
              const selectedSizes = AVAILABLE_SIZES.filter((s) => group.sizes[s]);
              return (
                <div key={group.id} className='border border-gray-300 rounded-lg p-4 bg-white shadow-sm'>
                  <div className='flex flex-wrap items-center justify-between gap-3 mb-3'>
                    <div className='flex items-center gap-3 flex-1 min-w-[220px]'>
                      <input
                        type="color"
                        value={group.colorHex}
                        onChange={(e) => updateColorField(group.id, 'colorHex', e.target.value)}
                        className='w-9 h-9 p-0.5 border border-gray-300 rounded cursor-pointer'
                        title='Pick color swatch'
                      />
                      <input
                        type="text"
                        value={group.color}
                        onChange={(e) => updateColorField(group.id, 'color', e.target.value)}
                        placeholder={`Color #${groupIndex + 1} name (e.g., Light Blue, Black)`}
                        className='flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm'
                        required
                      />
                    </div>
                    <div className='flex items-center gap-2'>
                      {colorGroups.length > 1 && selectedSizes.length > 0 && (
                        <button
                          type='button'
                          onClick={() => copySizePricesToAllColors(group)}
                          className='text-xs px-2.5 py-1 border border-gray-300 rounded hover:bg-gray-100'
                        >
                          Copy Prices to Other Colors
                        </button>
                      )}
                      {colorGroups.length > 1 && (
                        <button
                          type='button'
                          onClick={() => removeColorGroup(group.id)}
                          className='text-xs px-2.5 py-1 text-red-600 border border-red-200 rounded hover:bg-red-50'
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Per-Color Image Upload */}
                  <div className='mb-4'>
                    <p className='text-xs text-gray-500 mb-1.5'>
                      Upload images for {group.color.trim() || `Color #${groupIndex + 1}`} (up to 4):
                    </p>
                    <div className='flex gap-2 flex-wrap'>
                      {group.images.map((imgFile, imgIdx) => {
                        const inputId = `color-${group.id}-img-${imgIdx}`;
                        return (
                          <div key={inputId} className='relative'>
                            <label htmlFor={inputId}>
                              <img
                                className='w-16 h-16 object-cover cursor-pointer border rounded'
                                src={!imgFile ? assets.upload_area : URL.createObjectURL(imgFile)}
                                alt=""
                              />
                              <input
                                onChange={(e) => updateColorImage(group.id, imgIdx, e.target.files[0])}
                                type="file"
                                id={inputId}
                                hidden
                              />
                            </label>
                            {imgFile && (
                              <button
                                type='button'
                                onClick={() => updateColorImage(group.id, imgIdx, false)}
                                className='absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center'
                                title='Remove image'
                              >
                                ×
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Size Selector for this Color */}
                  <div className='mb-3'>
                    <p className='text-xs text-gray-500 mb-1.5'>Select available sizes for this color:</p>
                    <div className='flex gap-2 flex-wrap'>
                      {AVAILABLE_SIZES.map((size) => {
                        const active = Boolean(group.sizes[size]);
                        return (
                          <button
                            key={size}
                            type='button'
                            onClick={() => toggleSizeForColor(group.id, size)}
                            className={`${active ? 'bg-pink-100 border-pink-400 text-gray-900 font-medium' : 'bg-slate-100 border-gray-200 text-gray-600'} border px-3 py-1 rounded text-sm cursor-pointer`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price & Quantity Table for Selected Sizes */}
                  {selectedSizes.length > 0 && (
                    <div className='border-t pt-3 mt-2'>
                      <div className='grid grid-cols-[70px_1fr_1fr] gap-2 text-xs font-semibold text-gray-500 mb-2 px-1'>
                        <span>Size</span>
                        <span>Price ({currency})</span>
                        <span>Quantity (Stock)</span>
                      </div>
                      <div className='flex flex-col gap-2'>
                        {selectedSizes.map((size) => (
                          <div key={size} className='grid grid-cols-[70px_1fr_1fr] gap-2 items-center'>
                            <span className='inline-block text-center bg-gray-100 border border-gray-200 rounded py-1.5 text-sm font-medium text-gray-800'>
                              {size}
                            </span>
                            <input
                              type="number"
                              min="1"
                              required
                              value={group.sizes[size].price}
                              onChange={(e) => updateSizeVariantField(group.id, size, 'price', e.target.value)}
                              placeholder={`Price for ${size}`}
                              className='px-3 py-1.5 border border-gray-300 rounded text-sm'
                            />
                            <input
                              type="number"
                              min="0"
                              step="1"
                              required
                              value={group.sizes[size].stock}
                              onChange={(e) => updateSizeVariantField(group.id, size, 'stock', e.target.value)}
                              placeholder='Qty'
                              className='px-3 py-1.5 border border-gray-300 rounded text-sm'
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary Bar */}
      <div className='w-full max-w-[680px] px-4 py-2.5 bg-gray-100 border border-gray-200 rounded text-xs sm:text-sm flex flex-wrap gap-4 text-gray-700'>
        <span><b>Mode:</b> {hasColors ? 'Color-wise' : 'Size-only'}</span>
        <span><b>Variants:</b> {allVariants.length}</span>
        <span><b>Total Stock:</b> {totalStock}</span>
        {minPrice !== null && (
          <span>
            <b>Price:</b>{' '}
            {minPrice === maxPrice
              ? `${currency} ${minPrice}`
              : `${currency} ${minPrice} - ${currency} ${maxPrice}`}
          </span>
        )}
      </div>

      <div className='flex gap-2 mt-1'>
        <input onChange={() => setBestseller((prev) => !prev)} checked={bestseller} type="checkbox" id='bestseller' />
        <label className='cursor-pointer' htmlFor="bestseller">Add To Bestseller</label>
      </div>

      <button type='submit' disabled={loading} className='w-32 py-3 mt-1 bg-black text-white rounded disabled:opacity-50'>
        {loading ? 'ADDING...' : 'ADD'}
      </button>

    </form>
  );
};

export default Add
