import {
	IExecuteFunctions,
	INodeProperties,
	NodeApiError,
} from 'n8n-workflow';

interface OzonComment {
	author_role: 'seller' | 'buyer';
	text: string;
}

interface OzonMediaFile {
	url: string;
}

interface OzonReview {
	id: string;
	sku: number;
	text?: string;
	content?: string;
	rating: number;
	published_at: string;
	status: 'PROCESSED' | 'not_replied' | 'deleted';
	comments?: OzonComment[];
	author?: { id: number | null };
	product_name: string;
	pros?: string;
	advantages?: string;
	cons?: string;
	disadvantages?: string;
	media_files?: OzonMediaFile[];
}

export const operations: INodeProperties[] = [
	{
		displayName: 'Операция',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['reviews'],
			},
		},
		options: [
			{
				name: 'Получить новые отзывы',
				value: 'getNewReviews',
				action: 'Получить новые отзывы',
				description: 'Возвращает список новых/необработанных отзывов',
			},
			{
				name: 'Получить отзыв по ID',
				value: 'getReviewById',
				action: 'Получить отзыв по id',
				description: 'Возвращает информацию по одному отзыву',
			},
		],
		default: 'getNewReviews',
	},
];

export const fields: INodeProperties[] = [
	// getNewReviews
	{
		displayName: 'Лимит',
		name: 'limit',
		type: 'number',
		default: 50,
		displayOptions: { show: { resource: ['reviews'], operation: ['getNewReviews'] } },
		description: 'Количество отзывов для получения (макс. 100)',
	},
	{
		displayName: 'Только без ответа',
		name: 'onlyUnanswered',
		type: 'boolean',
		default: true,
		displayOptions: { show: { resource: ['reviews'], operation: ['getNewReviews'] } },
		description: 'Получить только те отзывы, на которые еще не было ответа',
	},
	// getReviewById
	{
		displayName: 'ID Отзыва',
		name: 'reviewId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: { show: { resource: ['reviews'], operation: ['getReviewById'] } },
		description: 'ID отзыва для получения',
	},
];

export async function getNewReviews(this: IExecuteFunctions, index: number) {
	const limit = this.getNodeParameter('limit', index) as number;
	const onlyUnanswered = this.getNodeParameter('onlyUnanswered', index) as boolean;

	const body = {
		filter: {
			status: onlyUnanswered ? 'not_replied' : undefined,
		},
		limit,
		sort_dir: 'DESC',
	};

	const response = await this.helpers.requestWithAuthentication.call(this, 'ozonApi', {
		method: 'POST',
		url: '/v1/review/list',
		body,
	});

	if (!Array.isArray(response.reviews)) {
		throw new NodeApiError(this.getNode(), response, { message: 'Ответ API не содержит массив отзывов' });
	}

	return response.reviews.map((r: OzonReview) => ({
		reviewId: r.id,
		sku: r.sku,
		text: r.text || r.content || '',
		rating: r.rating,
		createdAt: r.published_at,
		hasAnswer: r.status === 'PROCESSED',
		answerText: r.comments?.find((c: OzonComment) => c.author_role === 'seller')?.text || null,
		buyerId: r.author?.id || null,
		productName: r.product_name,
		pros: r.pros || r.advantages || '',
		cons: r.cons || r.disadvantages || '',
		images: Array.isArray(r.media_files) ? r.media_files.map((m: OzonMediaFile) => m.url || m) : [],
	}));
}

export async function getReviewById(this: IExecuteFunctions, index: number) {
	const reviewId = this.getNodeParameter('reviewId', index) as string;

	const body = {
		review_id: [reviewId],
		limit: 1,
	};

	const response = await this.helpers.requestWithAuthentication.call(this, 'ozonApi', {
		method: 'POST',
		url: '/v2/review/list', // v2 allows filtering by review_id
		body,
	});

	if (!Array.isArray(response.reviews) || response.reviews.length === 0) {
		throw new NodeApiError(this.getNode(), response, { message: `Отзыв с ID ${reviewId} не найден` });
	}

	const r: OzonReview = response.reviews[0];

	return [{
		reviewId: r.id,
		sku: r.sku,
		text: r.text || r.content || '',
		rating: r.rating,
		createdAt: r.published_at,
		hasAnswer: r.status === 'PROCESSED',
		answerText: r.comments?.find((c: OzonComment) => c.author_role === 'seller')?.text || null,
		buyerId: r.author?.id || null,
		productName: r.product_name,
		pros: r.pros || r.advantages || '',
		cons: r.cons || r.disadvantages || '',
		images: Array.isArray(r.media_files) ? r.media_files.map((m: OzonMediaFile) => m.url || m) : [],
	}];
}