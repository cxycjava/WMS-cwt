'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface InventoryItem {
  id: number;
  quantity: number;
  product: {
    id: number;
    sku: string;
    barcode: string | null;
    name: string;
    unit: string;
    price: number | null;
    sellingPrice: number | null;
    minStock: number | null;
    maxStock: number | null;
  };
  warehouse: {
    id: number;
    name: string;
    code: string;
  };
  location: {
    id: number | null;
    code: string | null;
    name: string | null;
  };
}

export default function InventoryPage() {
  const router = useRouter();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInventory();
  }, [keyword]);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const url = `/api/inventory${keyword ? `?keyword=${keyword}` : ''}`;
      const response = await fetch(url);
      const result = await response.json();

      if (result.success) {
        setInventory(result.data.list);
      } else {
        if (result.message === '未登录') {
          router.push('/login');
        } else {
          setError(result.message);
        }
      }
    } catch (error) {
      setError('获取库存列表失败');
    } finally {
      setLoading(false);
    }
  };

  const isLowStock = (item: InventoryItem) => {
    return item.product.minStock && item.quantity < item.product.minStock;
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
            <h1 className="text-xl font-bold text-gray-900">库存查询</h1>
            <div className="w-20"></div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 搜索框 */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="搜索商品（SKU、名称、条形码）"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-600">加载中...</div>
          </div>
        ) : inventory.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500">暂无库存数据</div>
          </div>
        ) : (
          <div className="bg-white shadow-md rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    商品信息
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    仓库
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    库位
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    库存数量
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    销售价
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    库存预警
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {inventory.map((item) => (
                  <tr 
                    key={item.id} 
                    className={`hover:bg-gray-50 ${isLowStock(item) ? 'bg-red-50' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{item.product.name}</div>
                        <div className="text-sm text-gray-500">SKU: {item.product.sku}</div>
                        {item.product.barcode && (
                          <div className="text-xs text-gray-400">条码: {item.product.barcode}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.warehouse.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {item.location?.name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-lg font-semibold ${
                        isLowStock(item) ? 'text-red-600' : 'text-gray-900'
                      }`}>
                        {item.quantity}
                      </span>
                      <span className="text-sm text-gray-500 ml-1">{item.product.unit}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {item.product.sellingPrice ? `¥${item.product.sellingPrice.toFixed(2)}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {item.product.minStock ? (
                        <div>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            isLowStock(item) 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {isLowStock(item) ? '库存不足' : '正常'}
                          </span>
                          {item.product.minStock > 0 && (
                            <div className="text-xs text-gray-500 mt-1">
                              最低: {item.product.minStock}
                            </div>
                          )}
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
