/**
 * Export utilities for sales analytics data
 */

interface SaleData {
  saleId: number;
  productName: string;
  originalPrice: number;
  salePrice: number;
  discountPercent: number | null;
  startDate: Date;
  endDate: Date;
  active: boolean;
  unitsSold: number;
  revenue: number;
  revenueWithoutSale: number;
  discountAmount: number;
}

interface OverviewData {
  totalRevenue: number;
  totalDiscountAmount: number;
  totalUnitsSold: number;
  activeSalesCount: number;
  totalSalesCount: number;
  avgDiscountPercent: number;
}

/**
 * Convert sales data to CSV format
 */
export function exportToCSV(sales: SaleData[], overview: OverviewData, startDate: string, endDate: string) {
  // Create CSV header
  const headers = [
    'Product Name',
    'Original Price',
    'Sale Price',
    'Discount %',
    'Start Date',
    'End Date',
    'Status',
    'Units Sold',
    'Revenue',
    'Revenue Without Sale',
    'Discount Amount',
    'Savings'
  ];

  // Create CSV rows
  const rows = sales.map(sale => {
    const discountPercent = sale.discountPercent || 
      ((sale.originalPrice - sale.salePrice) / sale.originalPrice * 100);
    
    return [
      sale.productName,
      `$${sale.originalPrice.toFixed(2)}`,
      `$${sale.salePrice.toFixed(2)}`,
      `${discountPercent.toFixed(1)}%`,
      new Date(sale.startDate).toLocaleDateString(),
      new Date(sale.endDate).toLocaleDateString(),
      sale.active ? 'Active' : 'Ended',
      sale.unitsSold.toString(),
      `$${sale.revenue.toFixed(2)}`,
      `$${sale.revenueWithoutSale.toFixed(2)}`,
      `$${sale.discountAmount.toFixed(2)}`,
      `$${(sale.revenueWithoutSale - sale.revenue).toFixed(2)}`
    ];
  });

  // Add summary section
  const summaryRows = [
    [],
    ['SUMMARY'],
    ['Date Range', `${startDate} to ${endDate}`],
    ['Total Sales', overview.totalSalesCount.toString()],
    ['Active Sales', overview.activeSalesCount.toString()],
    ['Total Revenue', `$${overview.totalRevenue.toFixed(2)}`],
    ['Total Units Sold', overview.totalUnitsSold.toString()],
    ['Total Discounts Given', `$${overview.totalDiscountAmount.toFixed(2)}`],
    ['Average Discount', `${overview.avgDiscountPercent.toFixed(1)}%`],
    ['Potential Revenue (Without Sales)', `$${(overview.totalRevenue + overview.totalDiscountAmount).toFixed(2)}`]
  ];

  // Combine all rows
  const allRows = [headers, ...rows, ...summaryRows];

  // Convert to CSV string
  const csvContent = allRows
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `sales-analytics-${startDate}-to-${endDate}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Convert sales data to Excel format (using HTML table method)
 */
export function exportToExcel(sales: SaleData[], overview: OverviewData, startDate: string, endDate: string) {
  // Create HTML table
  let html = '<html><head><meta charset="utf-8"></head><body><table border="1">';
  
  // Add header
  html += '<thead><tr>';
  html += '<th>Product Name</th>';
  html += '<th>Original Price</th>';
  html += '<th>Sale Price</th>';
  html += '<th>Discount %</th>';
  html += '<th>Start Date</th>';
  html += '<th>End Date</th>';
  html += '<th>Status</th>';
  html += '<th>Units Sold</th>';
  html += '<th>Revenue</th>';
  html += '<th>Revenue Without Sale</th>';
  html += '<th>Discount Amount</th>';
  html += '<th>Savings</th>';
  html += '</tr></thead>';
  
  // Add data rows
  html += '<tbody>';
  sales.forEach(sale => {
    const discountPercent = sale.discountPercent || 
      ((sale.originalPrice - sale.salePrice) / sale.originalPrice * 100);
    
    html += '<tr>';
    html += `<td>${sale.productName}</td>`;
    html += `<td>$${sale.originalPrice.toFixed(2)}</td>`;
    html += `<td>$${sale.salePrice.toFixed(2)}</td>`;
    html += `<td>${discountPercent.toFixed(1)}%</td>`;
    html += `<td>${new Date(sale.startDate).toLocaleDateString()}</td>`;
    html += `<td>${new Date(sale.endDate).toLocaleDateString()}</td>`;
    html += `<td>${sale.active ? 'Active' : 'Ended'}</td>`;
    html += `<td>${sale.unitsSold}</td>`;
    html += `<td>$${sale.revenue.toFixed(2)}</td>`;
    html += `<td>$${sale.revenueWithoutSale.toFixed(2)}</td>`;
    html += `<td>$${sale.discountAmount.toFixed(2)}</td>`;
    html += `<td>$${(sale.revenueWithoutSale - sale.revenue).toFixed(2)}</td>`;
    html += '</tr>';
  });
  html += '</tbody>';
  
  // Add summary section
  html += '<tbody>';
  html += '<tr><td colspan="12">&nbsp;</td></tr>';
  html += '<tr><td colspan="12" style="font-weight:bold; background-color:#f0f0f0;">SUMMARY</td></tr>';
  html += `<tr><td colspan="2">Date Range</td><td colspan="10">${startDate} to ${endDate}</td></tr>`;
  html += `<tr><td colspan="2">Total Sales</td><td colspan="10">${overview.totalSalesCount}</td></tr>`;
  html += `<tr><td colspan="2">Active Sales</td><td colspan="10">${overview.activeSalesCount}</td></tr>`;
  html += `<tr><td colspan="2">Total Revenue</td><td colspan="10">$${overview.totalRevenue.toFixed(2)}</td></tr>`;
  html += `<tr><td colspan="2">Total Units Sold</td><td colspan="10">${overview.totalUnitsSold}</td></tr>`;
  html += `<tr><td colspan="2">Total Discounts Given</td><td colspan="10">$${overview.totalDiscountAmount.toFixed(2)}</td></tr>`;
  html += `<tr><td colspan="2">Average Discount</td><td colspan="10">${overview.avgDiscountPercent.toFixed(1)}%</td></tr>`;
  html += `<tr><td colspan="2">Potential Revenue (Without Sales)</td><td colspan="10">$${(overview.totalRevenue + overview.totalDiscountAmount).toFixed(2)}</td></tr>`;
  html += '</tbody>';
  
  html += '</table></body></html>';
  
  // Create and download file
  const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `sales-analytics-${startDate}-to-${endDate}.xls`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
