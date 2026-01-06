'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Warehouse {
  id: number;
  name: string;
  code: string;
}

interface Product {
  id: number;
  sku: string;
  barcode: string | null;
  name: string;
  unit: string;
}

export default function ScanInboundPage() {
  const router = useRouter();
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [barcode, setBarcode] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [warehouseId, setWarehouseId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [foundProduct, setFoundProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const result = await response.json();

      if (result.success) {
        setWarehouses(result.data.list);
        if (result.data.list.length > 0) {
          setWarehouseId(result.data.list[0].id.toString());
        }
      } else {
        if (result.message === '未登录') {
          router.push('/login');
        } else {
          setError(result.message);
        }
      }
    } catch (error) {
      setError('获取仓库列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchProduct = async () => {
    if (!barcode) return;

    try {
      const response = await fetch(`/api/products?keyword=${barcode}`);
      const result = await response.json();

      if (result.success && result.data.list.length > 0) {
        const product = result.data.list.find((p: Product) => p.barcode === barcode);
        if (product) {
          setFoundProduct(product);
          setError('');
        } else {
          setFoundProduct(null);
          setError('未找到该条形码对应的商品');
        }
      } else {
        setFoundProduct(null);
        setError('未找到该条形码对应的商品');
      }
    } catch (error) {
      setFoundProduct(null);
      setError('查询商品失败');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    if (!barcode || !warehouseId || !quantity) {
      setError('请填写必填字段');
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/inbound/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          barcode,
          warehouseId: parseInt(warehouseId),
          quantity: parseInt(quantity),
          locationId: locationId ? parseInt(locationId) : null,
          remark,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setSuccess(`入库成功！商品: ${result.data.product.name}, 数量: ${quantity}`);
        setBarcode('');
        setQuantity('1');
        setRemark('');
        setFoundProduct(null);
        
        // 3秒后清除成功消息
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(result.message || '入库失败');
      }
    } catch (error) {
      setError('入库失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">
              ← 返回仪表盘
            </Link>
            <h1 className="text-xl font-bold text-gray-900">条码入库</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-2xl mx-auto">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
              {success}
            </div>
          )}

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">扫描入库</h2>

            <form onSubmit={handleSubmit}>
              <div className="space-y-6">
                {/* 仓库选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    仓库 <span className="text-red-500">*</span>
                  </label>
                  {loading ? (
                    <div className="text-sm text-gray-500">加载中...</div>
                  ) : (
                    <select
                      value={warehouseId}
                      onChange={(e) => setWarehouseId(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {warehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name} ({warehouse.code})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* 条形码输入 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    条形码 <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={barcode}
                      onChange={(e) => {
                        setBarcode(e.target.value);
                        setError('');
                      }}
                      onBlur={handleSearchProduct}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchProduct();
                        }
                      }}
                      placeholder="扫描或输入条形码"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSearchProduct}
                      className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
                    >
                      查询
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    使用扫描枪扫描条形码，然后点击查询或按回车键
                  </p>
                </div>

                {/* 商品信息展示 */}
                {foundProduct && (
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                    <h3 className="text-sm font-medium text-blue-900 mb-2">商品信息</h3>
                    <div className="space-y-1 text-sm">
                      <div>
                        <span className="text-gray-600">名称:</span>{' '}
                        <span className="font-medium">{foundProduct.name}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">SKU:</span>{' '}
                        <span>{foundProduct.sku}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">条形码:</span>{' '}
                        <span>{foundProduct.barcode}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">单位:</span>{' '}
                        <span>{foundProduct.unit}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 数量输入 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    入库数量 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    min="1"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {foundProduct && (
                    <p className="mt-1 text-sm text-gray-500">单位: {foundProduct.unit}</p>
                  )}
                </div>

                {/* 备注 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    备注
                  </label>
                  <textarea
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    rows={3}
                    placeholder="可选备注信息"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 提交按钮 */}
                <button
                  type="submit"
                  disabled={submitting || !foundProduct}
                  className="w-full px-4 py-3 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-400"
                >
                  {submitting ? '入库中...' : '确认入库'}
                </button>
              </div>
            </form>

            {/* 使用说明 */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-3">使用说明</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>1. 选择要入库的仓库</li>
                <li>2. 使用扫描枪扫描商品条形码，或手动输入</li>
                <li>3. 点击"查询"按钮或按回车键确认商品</li>
                <li>4. 输入入库数量</li>
                <li>5. 点击"确认入库"按钮完成入库</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
