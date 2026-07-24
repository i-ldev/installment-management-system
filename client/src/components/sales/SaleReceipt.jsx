const SaleReceipt = ({ sale, onClose }) => {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <div id="receipt-area">
          {/* Receipt Header */}
          <div className="text-center mb-6 border-b pb-4">
            <h1 className="text-2xl font-bold">InstallMS</h1>
            <p className="text-sm text-gray-500">123 Business St, City</p>
            <p className="text-sm text-gray-500">Tel: 0300-1234567</p>
          </div>

          {/* Receipt Details */}
          <div className="mb-4 text-sm">
            <p><span className="font-bold">Receipt #:</span> {sale._id.substring(0, 8).toUpperCase()}</p>
            <p><span className="font-bold">Date:</span> {new Date(sale.saleDate).toLocaleDateString()}</p>
            <p><span className="font-bold">Customer:</span> {sale.customerId?.name}</p>
            <p><span className="font-bold">Phone:</span> {sale.customerId?.phone}</p>
          </div>

          {/* Items Table */}
          <table className="w-full text-sm mb-4 border-t border-b">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Item (IMEI)</th>
                <th className="text-right py-2">Price</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => (
                <tr key={index} className="border-b">
                  <td className="py-2">
                    {item.stockUnitId?.productId?.name || 'Item'}<br/>
                    <span className="text-xs text-gray-500">IMEI: {item.stockUnitId?.imei}</span>
                  </td>
                  <td className="text-right py-2">${item.unitPrice.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end text-sm space-y-1">
            <div className="w-1/2">
              <div className="flex justify-between"><span>Subtotal:</span><span>${(sale.totalAmount + sale.discount - sale.tax).toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Discount:</span><span>-${sale.discount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Tax:</span><span>+${sale.tax.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold text-lg border-t mt-1 pt-1"><span>Total:</span><span>${sale.totalAmount.toFixed(2)}</span></div>
              <div className="flex justify-between mt-2"><span>Paid via:</span><span className="font-bold uppercase">{sale.saleType}</span></div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-8 text-xs text-gray-500">
            <p>Thank you for your business!</p>
            <p>Items are non-refundable. 1 Year Warranty.</p>
          </div>
        </div>

        {/* Action Buttons (hidden when printing) */}
        <div className="flex justify-end gap-2 mt-6 no-print">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300">Close</button>
          <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Print / Save as PDF</button>
        </div>
      </div>
    </div>
  );
};

export default SaleReceipt;