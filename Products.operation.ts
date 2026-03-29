import {
	IExecuteFunctions,
	INodeProperties,
	NodeApiError,
} from 'n8n-workflow';

export const operations: INodeProperties[] = [
	{
		displayName: 'Операция',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['products'],
			},
		},
		options: [
			{
				name: 'Получить информацию о товаре',
				value: 'getProductInfo',
				action: 'Получить информацию о товаре',
				description: 'Возвращает данные о товаре по его SKU',
			},
		],
		default: 'getProductInfo',
	},
];

export const fields: INodeProperties[] = [
	{
		displayName: 'SKU',
		name: 'sku',
		type: 'string',
		default: '',
		required: true,
		displayOptions: { show: { resource: ['products'], operation: ['getProductInfo'] } },
		description: 'SKU товара для получения информации',
	},
];

export async function getProductInfo(this: IExecuteFunctions, index: number) {
	const sku = this.getNodeParameter('sku', index, '') as string;

	const body = { sku: [Number(sku)] };

	const response = await this.helpers.requestWithAuthentication.call(this, 'ozonApi', {
		method: 'POST',
		url: '/v2/product/info',
		body,
	});

	if (!response.result?.items || response.result.items.length === 0) {
		throw new NodeApiError(this.getNode(), response, { message: `Товар с SKU ${sku} не найден` });
	}

	const item = response.result.items[0];

	return [{
		sku: item.sku,
		name: item.name,
		category: item.category_id,
		price: item.price,
		offerId: item.offer_id,
		barcode: item.barcode,
	}];
}