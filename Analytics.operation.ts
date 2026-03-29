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
				resource: ['analytics'],
			},
		},
		options: [
			{
				name: 'Статистика отзывов по SKU',
				value: 'getReviewStatsBySku',
				action: 'Получить статистику отзывов по sku',
				description: 'Считает базовую статистику по отзывам для товара',
			},
		],
		default: 'getReviewStatsBySku',
	},
];

export const fields: INodeProperties[] = [
	{
		displayName: 'SKU',
		name: 'sku',
		type: 'string',
		default: '',
		required: true,
		displayOptions: { show: { resource: ['analytics'], operation: ['getReviewStatsBySku'] } },
		description: 'SKU товара для сбора статистики',
	},
	// dateFrom и dateTo не поддерживаются в /v1/review/list, поэтому они опущены
];

interface OzonReviewForStats {
	rating: number;
}

export async function getReviewStatsBySku(this: IExecuteFunctions, index: number) {
	const sku = this.getNodeParameter('sku', index, '') as string;

	const body = {
		filter: {
			product_id: [Number(sku)],
		},
		limit: 1000, // Максимальный лимит для сбора всех отзывов
	};

	const response = await this.helpers.requestWithAuthentication.call(this, 'ozonApi', {
		method: 'POST',
		url: '/v1/review/list',
		body,
	});

	if (!Array.isArray(response.reviews)) {
		throw new NodeApiError(this.getNode(), response, { message: 'Ответ API не содержит массив отзывов' });
	}

	const reviews: OzonReviewForStats[] = response.reviews;
	const totalReviews = reviews.length;

	if (totalReviews === 0) {
		return [{
			totalReviews: 0,
			averageRating: 0,
			negativeCount: 0,
			negativePercentage: 0,
		}];
	}

	const totalRating = reviews.reduce((sum: number, review: OzonReviewForStats) => sum + review.rating, 0);
	const averageRating = totalRating / totalReviews;
	const negativeCount = reviews.filter((r: OzonReviewForStats) => r.rating <= 2).length;
	const negativePercentage = (negativeCount / totalReviews) * 100;

	return [{
		totalReviews,
		averageRating: parseFloat(averageRating.toFixed(2)),
		negativeCount,
		negativePercentage: parseFloat(negativePercentage.toFixed(2)),
	}];
}