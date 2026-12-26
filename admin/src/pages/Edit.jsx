import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import axios from 'axios'
import { backendUrl, currency } from '../App'
import { toast } from 'react-toastify'

const AVAILABLE_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const padToFourSlots = (urls = []) => {
  const arr = Array.isArray(urls) ? urls.slice(0, 4) : [];
  while (arr.length < 4) arr.push(false);
  return arr;
};

const createEmptyColorGroup = (defaultName = '', defaultHex = '#000000') => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  color: defaultName,
  colorHex: defaultHex,
  images: [false, false, false, false], // each slot: false | existingUrl (string) | File
  sizes: {} // { [size]: { price: string, stock: string } }
});

const getPreviewSrc = (slot) => {
  if (!slot) return assets.upload_area;
  if (typeof slot === 'string') return slot;
  return URL.createObjectURL(slot);
};

const Edit = ({ token }) => {

  const { id } = useParams();
  const navigate = useNavigate();

  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);

  const [hasColors, setHasColors] = useState(false);
  const [generalImages, setGeneralImages] = useState([false, false, false, false]);

  const [name, setName] = useState('');
  const [defaultPrice, setDefaultPrice] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Men');
  const [subCategory, setSubCategory] = useState('Topwear');
  const [bestseller, setBestseller] = useState(false);

  const [simpleSizes, setSimpleSizes] = useState({});
  const [colorGroups, setColorGroups] = useState([createEmptyColorGroup()]);

  useEffect(() => {
    const fetchProduct = async () => {
      setFetching(true);
      try {
        const response = await axios.post(backendUrl + '/api/product/single', { productId: id });
        if (!response.data.success || !response.data.product) {
          toast.error(response.data.message || 'Product not found');
          navigate('/list');
          return;
        }

        const p = response.data.product;
        setName(p.name || '');
        setDescription(p.description || '');
        setCategory(p.category || 'Men');
        setSubCategory(p.subCategory || 'Topwear');
        setBestseller(Boolean(p.bestseller));
        setDefaultPrice(p.price ? String(p.price) : '');

        const isColorWise = typeof p.hasColors === 'boolean'
          ? p.hasColors
          : (Array.isArray(p.variants) && p.variants.some((v) => v.color && v.color.trim() !== ''));

        setHasColors(isColorWise);
        setGeneralImages(padToFourSlots(p.image));

        if (isColorWise) {
          const colorImagesMap = new Map(
            (p.colors || []).map((c) => [c.name, { hex: c.hex || '#000000', images: c.images || [] }])
          );

          const groupMap = new Map();
          for (const v of (p.variants || [])) {
            const cName = v.color || 'Default';
            if (!groupMap.has(cName)) {
              const meta = colorImagesMap.get(cName);
              groupMap.set(cName, {
                id: `${cName}-${Math.random().toString(36).slice(2, 7)}`,
                color: cName,
                colorHex: v.colorHex || meta?.hex || '#000000',
                images: padToFourSlots(meta?.images?.length ? meta.images : p.image),
                sizes: {}
              });
            }
            groupMap.get(cName).sizes[v.size] = {
              price: String(v.price ?? p.price ?? ''),
              stock: String(v.stock ?? 0)
            };
          }

          const groups = Array.from(groupMap.values());
          setColorGroups(groups.length > 0 ? groups : [createEmptyColorGroup()]);
          setSimpleSizes({});
        } else {
          const sMap = {};
          if (Array.isArray(p.variants) && p.variants.length > 0) {
            for (const v of p.variants) {
              sMap[v.size] = {
                price: String(v.price ?? p.price ?? ''),
                stock: String(v.stock ?? 0)
              };
            }
          } else {
            for (const s of (p.sizes || [])) {
              sMap[s] = {
                price: String(p.price ?? ''),
                stock: '0'
              };
            }
          }
          setSimpleSizes(sMap);
          setColorGroups([createEmptyColorGroup()]);
        }
      } catch (error) {
        console.log(error);
        toast.error(error.response?.data?.message || error.message);
        navigate('/list');
      } finally {
        setFetching(false);
      }
    };

    fetchProduct();
  }, [id, navigate]);

  // ---- Non-color handlers ----
  const updateGeneralImage = (idx, fileOrFalse) => {
    setGeneralImages((prev) => {
      const next = [...prev];
      next[idx] = fileOrFalse || false;
      return next;
    });
  };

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

  const updateColorImage = (groupId, imgIndex, fileOrFalse) => {
    setColorGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextImages = [...g.images];
        nextImages[imgIndex] = fileOrFalse || false;
        return { ...g, images: nextImages };
      })
    );
  };

  const getSuggestedPriceForSize = (size) => {
    for (const group of colorGroups) {
      if (group.sizes[size]?.price) return group.sizes[size].price;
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
        if (!grp.images.some(Boolean)) {
          toast.error(`Please keep or upload at least one image for color "${grp.color.trim()}"`);
          return;
        }
        if (Object.keys(grp.sizes).length === 0) {
          toast.error(`Please select at least one size for color "${grp.color.trim()}"`);
          return;
        }
      }
    } else {
      if (!generalImages.some(Boolean)) {
        toast.error('Please keep or upload at least one product image');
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

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('id', id);
      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', String(minPrice));
      formData.append('category', category);
      formData.append('subCategory', subCategory);
      formData.append('hasColors', String(hasColors));
      formData.append('variants', JSON.stringify(allVariants));
      formData.append('bestseller', String(bestseller));

      if (hasColors) {
        const meta = colorGroups.map((g, grpIdx) => {
          const slots = g.images.map((slot, imgIdx) => {
            if (!slot) return null;
            if (typeof slot === 'string') return slot;
            const fieldName = `colorImg_${grpIdx}_${imgIdx}`;
            formData.append(fieldName, slot);
            return `__NEW__:${fieldName}`;
          });
          return {
            color: g.color.trim(),
            colorHex: g.colorHex,
            imageSlots: slots
          };
        });
        formData.append('colorGroupsMeta', JSON.stringify(meta));
      } else {
        const slots = generalImages.map((slot, idx) => {
          if (!slot) return null;
          if (typeof slot === 'string') return slot;
          const fieldName = `generalImg_${idx}`;
          formData.append(fieldName, slot);
          return `__NEW__:${fieldName}`;
        });
        formData.append('imageSlots', JSON.stringify(slots));
      }

      const response = await axios.post(backendUrl + '/api/product/update', formData, { headers: { token } });

      if (response.data.success) {
        toast.success(response.data.message);
        navigate('/list');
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

  if (fetching) {
    return <p className='text-gray-600'>Loading product details...</p>;
  }

  const selectedSimpleSizes = AVAILABLE_SIZES.filter((s) => simpleSizes[s]);

  return (
    <form onSubmit={onSubmitHandler} className='flex flex-col w-full items-start gap-4 pb-10'>

      <div className='w-full max-w-[680px] flex items-center justify-between'>
        <h2 className='text-2xl font-bold text-gray-800'>Edit Product</h2>
        <button
          type='button'
          onClick={() => navigate('/list')}
          className='px-3 py-1.5 text-sm border border-gray-300 rounded bg-white hover:bg-gray-100'
        >
          ← Back to List
        </button>
      </div>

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

      {/* General Images (Non-color mode) */}
      {!hasColors && (
        <div>
          <p className='mb-2 font-medium'>Product Images (click an image to replace, or × to remove)</p>
          <div className='flex gap-2 flex-wrap'>
            {generalImages.map((slot, idx) => {
              const inputId = `edit-general-img-${idx}`;
              return (
                <div key={inputId} className='relative'>
                  <label htmlFor={inputId}>
                    <img
                      className='w-20 h-20 object-cover cursor-pointer border rounded'
                      src={getPreviewSrc(slot)}
                      alt=""
                    />
                    <input
                      onChange={(e) => {
                        if (e.target.files?.[0]) updateGeneralImage(idx, e.target.files[0]);
                      }}
                      type="file"
                      id={inputId}
                      hidden
                    />
                  </label>
                  {slot && (
                    <button
                      type='button'
                      onClick={() => updateGeneralImage(idx, false)}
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
      )}

      <div className='w-full'>
        <p className='mb-2 font-medium'>Product Name</p>
        <input onChange={(e) => setName(e.target.value)} value={name} className='w-full max-w-[550px] px-3 py-2 border border-gray-300 rounded bg-white' type="text" placeholder='Type here' required />
      </div>

      <div className='w-full'>
        <p className='mb-2 font-medium'>Product Description</p>
        <textarea onChange={(e) => setDescription(e.target.value)} value={description} className='w-full max-w-[550px] px-3 py-2 border border-gray-300 rounded bg-white' rows={3} placeholder='Write Content here' required />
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
          <p className='mb-2 font-medium'>Product Subcategory (Type)</p>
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
              className='w-full px-3 py-2 sm:w-[140px] border border-gray-300 rounded bg-white'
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

      {/* MODE 1: WITHOUT COLORS */}
      {!hasColors && (
        <div className='w-full max-w-[680px] mt-2 border border-gray-300 rounded-lg p-4 bg-white shadow-sm'>
          <p className='font-semibold text-gray-800 mb-1'>Product Sizes, Prices & Stock Quantities</p>
          <p className='text-xs text-gray-500 mb-3'>Toggle sizes and update price & stock quantity for each size.</p>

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

      {/* MODE 2: COLOR-WISE */}
      {hasColors && (
        <div className='w-full max-w-[680px] mt-2'>
          <div className='flex items-center justify-between mb-3'>
            <div>
              <p className='font-semibold text-gray-800'>Color-wise Images, Sizes, Prices & Stock Quantities</p>
              <p className='text-xs text-gray-500'>Edit images, sizes, per-size prices, and stock quantities for each color.</p>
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
                        placeholder={`Color #${groupIndex + 1} name`}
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

                  {/* Per-Color Images */}
                  <div className='mb-4'>
                    <p className='text-xs text-gray-500 mb-1.5'>
                      Images for {group.color.trim() || `Color #${groupIndex + 1}`} (click to replace/add, × to remove):
                    </p>
                    <div className='flex gap-2 flex-wrap'>
                      {group.images.map((slot, imgIdx) => {
                        const inputId = `edit-color-${group.id}-img-${imgIdx}`;
                        return (
                          <div key={inputId} className='relative'>
                            <label htmlFor={inputId}>
                              <img
                                className='w-16 h-16 object-cover cursor-pointer border rounded'
                                src={getPreviewSrc(slot)}
                                alt=""
                              />
                              <input
                                onChange={(e) => {
                                  if (e.target.files?.[0]) updateColorImage(group.id, imgIdx, e.target.files[0]);
                                }}
                                type="file"
                                id={inputId}
                                hidden
                              />
                            </label>
                            {slot && (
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

                  {/* Sizes for this Color */}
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
        <input onChange={() => setBestseller((prev) => !prev)} checked={bestseller} type="checkbox" id='edit-bestseller' />
        <label className='cursor-pointer' htmlFor="edit-bestseller">Add To Bestseller</label>
      </div>

      <div className='flex gap-3 mt-1'>
        <button type='submit' disabled={saving} className='px-6 py-3 bg-black text-white rounded disabled:opacity-50'>
          {saving ? 'SAVING...' : 'UPDATE PRODUCT'}
        </button>
        <button
          type='button'
          onClick={() => navigate('/list')}
          className='px-6 py-3 border border-gray-300 bg-white text-gray-700 rounded hover:bg-gray-100'
        >
          Cancel
        </button>
      </div>

    </form>
  );
};

export default Edit
